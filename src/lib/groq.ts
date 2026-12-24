import {
  type ChatMessage,
  type ClusterBrief,
  type CreateLeadInput,
  deriveClusterKey,
  type Lead,
  type LeadAnalysis,
  LeadAnalysisSchema,
  type LeadUpdate,
  type PriorityTier,
  type ScoreFactor,
  SubtextSignalSchema,
} from "./types";
import { normalizeObjectionTag } from "./intelligence";

interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface GroqCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
}

function getGroqConfig() {
  const apiKey = process.env.GROQ_API_KEY;
  const baseUrl = (
    process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1"
  ).replace(/\/$/, "");
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

  if (!apiKey) {
    throw new Error(
      "Missing GROQ_API_KEY. Add it to .env.local to enable lead analysis and chat."
    );
  }

  return { apiKey, baseUrl, model };
}

async function callGroq(
  messages: GroqMessage[],
  options: { jsonMode?: boolean; temperature?: number; maxTokens?: number } = {}
): Promise<string> {
  const { apiKey, baseUrl, model } = getGroqConfig();

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens ?? 1400,
  };

  if (options.jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Groq API error (${res.status}): ${errText || res.statusText}`
    );
  }

  const data = (await res.json()) as GroqCompletionResponse;
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("Groq returned an empty response.");
  }

  return content;
}

function parseJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(cleaned) as Record<string, unknown>;
}

function normalizeScoreBreakdown(
  raw: unknown,
  fallbackScore: number
): ScoreFactor[] {
  const specs: Array<{ key: string; label: string; maxScore: number }> = [
    { key: "timeline", label: "Timeline urgency", maxScore: 35 },
    { key: "intent", label: "Intent signals", maxScore: 30 },
    { key: "budget", label: "Budget clarity", maxScore: 20 },
    { key: "objections", label: "Objection risk", maxScore: 15 },
  ];

  const list = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];

  if (list.length > 0) {
    return specs.map((spec) => {
      const match = list.find(
        (item) =>
          String(item.key || "").toLowerCase() === spec.key ||
          String(item.label || "").toLowerCase().includes(spec.key)
      );
      const val = match ? Math.round(Number(match.score) || 0) : Math.round((fallbackScore / 100) * spec.maxScore);
      const clamped = Math.max(0, Math.min(spec.maxScore, val));
      return {
        key: spec.key,
        label: spec.label,
        score: clamped,
        maxScore: spec.maxScore,
        reason: match?.reason
          ? String(match.reason).trim()
          : "Derived from lead details and message specificity.",
      };
    });
  }

  return specs.map((spec) => ({
    key: spec.key,
    label: spec.label,
    score: Math.round((fallbackScore / 100) * spec.maxScore),
    maxScore: spec.maxScore,
    reason: "Estimated from overall lead score.",
  }));
}

function deriveTier(score: number): PriorityTier {
  if (score >= 75) return "Hot";
  if (score >= 45) return "Warm";
  return "Cold";
}

function sanitizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const tag = normalizeObjectionTag(String(item));
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
    if (out.length >= 6) break;
  }
  return out;
}

const ANALYSIS_SYSTEM_PROMPT = `You are a senior real-estate sales operations analyst.
Analyze the incoming lead and return a crisp JSON object so a salesperson can triage it in under 5 seconds.

Return ONLY valid JSON matching this exact schema (no markdown fences, no extra keys):
{
  "summary": "1-2 concise sentences capturing who the buyer is, what they want, and their readiness.",
  "customerIntent": "Short phrase describing buying intent (e.g., 'Active buyer ready to tour').",
  "keyRequirements": ["3-6 crisp bullet strings of must-haves extracted from the form and message"],
  "objections": ["0-5 concise strings of concerns, hesitations, dealbreakers, or budget/market mismatches"],
  "objectionTags": ["0-5 normalized lowercase hyphenated tags reusing common names like: high-maintenance-fees, builder-delay-risk, interest-rate-concern, price-vs-resale, budget-gap, loan-pre-approval, property-tax-concern, bidding-war-risk, sunlight-layout, timeline-vague, spouse-approval, distance-to-it-corridor"],
  "recommendedNextAction": "One concrete, specific next step with a timeframe (e.g., call/email/tour/nurture).",
  "suggestedResponse": "A warm, natural, ready-to-send reply to the customer directly addressing their requirements and objections.",
  "scoreBreakdown": [
    { "key": "timeline", "label": "Timeline urgency", "score": 0, "maxScore": 35, "reason": "1 concise line explaining score" },
    { "key": "intent", "label": "Intent signals", "score": 0, "maxScore": 30, "reason": "1 concise line explaining score" },
    { "key": "budget", "label": "Budget clarity", "score": 0, "maxScore": 20, "reason": "1 concise line explaining score" },
    { "key": "objections", "label": "Objection risk", "score": 0, "maxScore": 15, "reason": "1 concise line explaining score (higher = easier to resolve)" }
  ],
  "priorityScore": 0,
  "priorityTier": "Hot" | "Warm" | "Cold",
  "urgencyReason": "One crisp sentence explaining why this score/tier was assigned.",
  "subtextSignal": {
    "status": "ALIGNED" | "CAUTION" | "MISMATCH",
    "stated": "What the lead claimed in the form (timeline, budget, requirement).",
    "observed": "What their actual phrasing/specificity reveals (e.g. polite stall, vague specs, only asking for PDFs, or confirming action).",
    "verdict": "Sharp 1-line read (e.g. 'Likely price-shopping, not ready to visit')."
  },
  "clusterKey": "Short grouping label formatted as 'Area • PropertyType' (e.g. 'Indiranagar • 3BHK' or 'West Loop • 2BR')"
}

Scoring Rubric:
- timeline (0-35): Immediate / <30 days (30-35), 1-2 months (22-29), 3-6 months (12-21), 6+ months / browsing (0-11).
- intent (0-30): Pre-approved/cash/relocation/requested tour (24-30), serious comparison/decision window (14-23), vague/passive inquiry (0-13).
- budget (0-20): Clear realistic budget & specs (15-20), somewhat flexible (8-14), vague/unrealistic mismatch (0-7).
- objections (0-15): Minor/solvable concerns (11-15), moderate hurdles like rate sensitivity (6-10), major dealbreaker/budget gap (0-5).
- priorityScore MUST equal the sum of the 4 scoreBreakdown scores (0-100).
- Tier: "Hot" (75-100), "Warm" (45-74), "Cold" (0-44).

Subtext Radar guide:
- "ALIGNED": Stated timeline, budget, and requirement match concrete action signals in the message.
- "CAUTION": Some hesitation, vague phrasing, rate/loan dependency, or missing specifics worth probing.
- "MISMATCH": Clear contradiction between stated urgency/budget and message phrasing (polite stall, brochure-only ask, broker fishing, unrealistic price ceiling).

Stay strictly grounded in the provided lead details. Never invent facts, inventory addresses, or prices not implied by the lead.`;

export async function analyzeLeadWithGroq(
  input: CreateLeadInput
): Promise<LeadAnalysis> {
  const userPrompt = `Analyze this incoming real-estate lead:

Name: ${input.name}
Location: ${input.location}
Property Requirement: ${input.propertyRequirement}
Budget: ${input.budget}
Buying Timeline: ${input.buyingTimeline}
Customer Message / Transcript:
"""
${input.customerMessage}
"""`;

  const raw = await callGroq(
    [
      { role: "system", content: ANALYSIS_SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    { jsonMode: true, temperature: 0.2, maxTokens: 1800 }
  );

  const parsed = parseJsonObject(raw);
  const rawScore = Math.max(
    0,
    Math.min(100, Math.round(Number(parsed.priorityScore) || 0))
  );
  const scoreBreakdown = normalizeScoreBreakdown(
    parsed.scoreBreakdown,
    rawScore
  );
  const computedScore = Math.max(
    0,
    Math.min(
      100,
      scoreBreakdown.reduce((sum, f) => sum + f.score, 0)
    )
  );
  const subtextParsed = SubtextSignalSchema.safeParse(parsed.subtextSignal);

  return LeadAnalysisSchema.parse({
    summary: String(parsed.summary || "").trim(),
    customerIntent: String(parsed.customerIntent || "").trim(),
    keyRequirements: Array.isArray(parsed.keyRequirements)
      ? parsed.keyRequirements.map(String).filter(Boolean).slice(0, 8)
      : [input.propertyRequirement],
    objections: Array.isArray(parsed.objections)
      ? parsed.objections.map(String).filter(Boolean).slice(0, 8)
      : [],
    recommendedNextAction: String(parsed.recommendedNextAction || "").trim(),
    suggestedResponse: String(parsed.suggestedResponse || "").trim(),
    priorityScore: computedScore,
    priorityTier: deriveTier(computedScore),
    urgencyReason: String(parsed.urgencyReason || "").trim(),
    scoreBreakdown,
    subtextSignal: subtextParsed.success
      ? subtextParsed.data
      : {
          status: "ALIGNED",
          stated: `${input.buyingTimeline} · ${input.budget}`,
          observed: "No contradiction flagged in message.",
          verdict: "Messaging aligns with stated details.",
        },
    objectionTags: sanitizeTags(parsed.objectionTags),
    clusterKey:
      typeof parsed.clusterKey === "string" && parsed.clusterKey.includes("•")
        ? parsed.clusterKey.trim()
        : deriveClusterKey(input.location, input.propertyRequirement),
  });
}

export interface ReEvaluationResult {
  priorityScore: number;
  priorityTier: PriorityTier;
  urgencyReason: string;
  scoreBreakdown: ScoreFactor[];
  subtextSignal: {
    status: "ALIGNED" | "CAUTION" | "MISMATCH";
    stated: string;
    observed: string;
    verdict: string;
  };
  objections: string[];
  objectionTags: string[];
  recommendedNextAction: string;
  suggestedResponse: string;
  shiftReason: string;
}

export async function reEvaluateLeadWithNote(
  lead: Lead,
  recentUpdates: LeadUpdate[],
  newNote: string
): Promise<ReEvaluationResult> {
  const historyBlock =
    recentUpdates.length > 0
      ? recentUpdates
          .slice(0, 5)
          .map(
            (u) =>
              `- [${u.createdAt.slice(0, 10)}] ${u.previousScore}→${u.newScore}: ${u.note}`
          )
          .join("\n")
      : "No prior call notes logged.";

  const systemPrompt = `You are a senior real-estate sales operations analyst re-evaluating a lead after a new salesperson call/update note.
Return ONLY valid JSON matching this schema:
{
  "scoreBreakdown": [
    { "key": "timeline", "label": "Timeline urgency", "score": 0, "maxScore": 35, "reason": "1 concise line" },
    { "key": "intent", "label": "Intent signals", "score": 0, "maxScore": 30, "reason": "1 concise line" },
    { "key": "budget", "label": "Budget clarity", "score": 0, "maxScore": 20, "reason": "1 concise line" },
    { "key": "objections", "label": "Objection risk", "score": 0, "maxScore": 15, "reason": "1 concise line" }
  ],
  "urgencyReason": "Updated 1-line explanation of current priority.",
  "shiftReason": "Sharp 1-line explanation of why the score changed (or stayed flat) based on the new note.",
  "subtextSignal": {
    "status": "ALIGNED" | "CAUTION" | "MISMATCH",
    "stated": "Original stated details vs update",
    "observed": "What the new note + phrasing actually signals",
    "verdict": "Crisp 1-line verdict"
  },
  "objections": ["Updated list of active objections/concerns (0-5 items)"],
  "objectionTags": ["Updated normalized lowercase hyphenated tags (0-5 items)"],
  "recommendedNextAction": "Refreshed next step matching the new situation.",
  "suggestedResponse": "Refreshed ready-to-send message matching the new situation."
}

Be realistic: positive progress (tour booked, pre-approval confirmed, liked unit) increases score; stalls, ghosting, new dealbreakers, or missed calls decrease score. Stay strictly grounded.`;

  const userPrompt = `CURRENT LEAD:
Name: ${lead.name}
Location: ${lead.location}
Requirement: ${lead.propertyRequirement}
Budget: ${lead.budget}
Timeline: ${lead.buyingTimeline}
Previous Score: ${lead.priorityScore}/100 (${lead.priorityTier})
Current Objections: ${lead.objections.join(" | ") || "None"}
Current Objection Tags: ${lead.objectionTags.join(", ") || "None"}

Original Inquiry:
"""
${lead.customerMessage}
"""

Prior Update Notes:
${historyBlock}

NEW CALL / UPDATE NOTE:
"""
${newNote}
"""`;

  const raw = await callGroq(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    { jsonMode: true, temperature: 0.25, maxTokens: 1600 }
  );

  const parsed = parseJsonObject(raw);
  const scoreBreakdown = normalizeScoreBreakdown(
    parsed.scoreBreakdown,
    lead.priorityScore
  );
  const newScore = Math.max(
    0,
    Math.min(
      100,
      scoreBreakdown.reduce((sum, f) => sum + f.score, 0)
    )
  );
  const subtextParsed = SubtextSignalSchema.safeParse(parsed.subtextSignal);

  return {
    priorityScore: newScore,
    priorityTier: deriveTier(newScore),
    urgencyReason: String(parsed.urgencyReason || lead.urgencyReason).trim(),
    scoreBreakdown,
    subtextSignal: subtextParsed.success
      ? subtextParsed.data
      : lead.subtextSignal,
    objections: Array.isArray(parsed.objections)
      ? parsed.objections.map(String).filter(Boolean).slice(0, 6)
      : lead.objections,
    objectionTags: Array.isArray(parsed.objectionTags)
      ? sanitizeTags(parsed.objectionTags)
      : lead.objectionTags,
    recommendedNextAction: String(
      parsed.recommendedNextAction || lead.recommendedNextAction
    ).trim(),
    suggestedResponse: String(
      parsed.suggestedResponse || lead.suggestedResponse
    ).trim(),
    shiftReason: String(
      parsed.shiftReason || "Re-scored using the latest update note."
    ).trim(),
  };
}

export async function rewriteResponseWithAngle(
  lead: Lead,
  objectionTag: string,
  angle: string
): Promise<string> {
  const systemPrompt = `You are a sharp real-estate sales copywriter.
Rewrite the salesperson's suggested response to ${lead.name} so it naturally weaves in the provided winning angle / counter-frame for the objection "${objectionTag}".
Rules:
1. Keep it concise, natural, warm, and ready to send (3-5 sentences max).
2. Stay grounded in ${lead.name}'s real details (location, budget, timeline, requirements).
3. Do NOT invent street addresses, fake property prices, or unverified claims.
4. Output ONLY the rewritten message text—no quotes, no preamble.`;

  const userPrompt = `Lead: ${lead.name}
Location: ${lead.location}
Requirement: ${lead.propertyRequirement}
Budget: ${lead.budget}
Timeline: ${lead.buyingTimeline}
Active Objections: ${lead.objections.join(" | ") || "None"}

Current Suggested Response:
${lead.suggestedResponse}

Winning Angle / Counter-Frame to Apply (for "${objectionTag}"):
${angle}`;

  return callGroq(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    { temperature: 0.4, maxTokens: 600 }
  );
}

export async function generateClusterBrief(
  clusterKey: string,
  leads: Lead[]
): Promise<ClusterBrief> {
  const systemPrompt = `You are a real-estate sales manager prepping a rep for a back-to-back "Call Sprint" across similar leads.
Return ONLY valid JSON:
{
  "pricingBenchmarks": "1-2 crisp sentences summarizing the budget band across these leads and where pricing tension sits.",
  "commonObjections": ["2-4 recurring objections across this batch"],
  "talkingPoints": ["2-3 sharp talking points, framing cues, or nearby landmarks/positioning angles strictly relevant to this area & segment"]
}
Stay grounded in the provided leads. Never invent specific listing street numbers.`;

  const leadSummaries = leads
    .map(
      (l, i) =>
        `${i + 1}. ${l.name} (${l.priorityTier} ${l.priorityScore}) — ${l.location} | ${l.budget} | ${l.buyingTimeline}\n   Req: ${l.propertyRequirement}\n   Objections: ${l.objections.join("; ") || "None"}\n   Tags: ${l.objectionTags.join(", ") || "None"}`
    )
    .join("\n");

  const raw = await callGroq(
    [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `Prepare a Call Sprint brief for cluster "${clusterKey}" (${leads.length} active leads):\n\n${leadSummaries}`,
      },
    ],
    { jsonMode: true, temperature: 0.3, maxTokens: 800 }
  );

  const parsed = parseJsonObject(raw);
  return {
    pricingBenchmarks: String(parsed.pricingBenchmarks || "").trim(),
    commonObjections: Array.isArray(parsed.commonObjections)
      ? parsed.commonObjections.map(String).filter(Boolean).slice(0, 5)
      : [],
    talkingPoints: Array.isArray(parsed.talkingPoints)
      ? parsed.talkingPoints.map(String).filter(Boolean).slice(0, 4)
      : [],
  };
}

export async function chatAboutLeadWithGroq(
  lead: Lead,
  history: ChatMessage[],
  userQuestion: string
): Promise<string> {
  const leadContext = `
=== ACTIVE LEAD CONTEXT ===
Name: ${lead.name}
Location: ${lead.location}
Property Requirement: ${lead.propertyRequirement}
Budget: ${lead.budget}
Buying Timeline: ${lead.buyingTimeline}
Priority: ${lead.priorityTier} (${lead.priorityScore}/100) — ${lead.urgencyReason}
Subtext Signal: ${lead.subtextSignal.status} — ${lead.subtextSignal.verdict}
Cluster: ${lead.clusterKey}

Original Customer Message:
"""
${lead.customerMessage}
"""

Analysis:
- Summary: ${lead.summary}
- Customer Intent: ${lead.customerIntent}
- Key Requirements: ${lead.keyRequirements.join(" | ")}
- Objections / Concerns: ${lead.objections.length > 0 ? lead.objections.join(" | ") : "None flagged"}
- Objection Tags: ${lead.objectionTags.join(", ") || "None"}
- Recommended Next Action: ${lead.recommendedNextAction}
- Current Suggested Response:
"""
${lead.suggestedResponse}
"""
===========================`.trim();

  const systemPrompt = `You are a practical real-estate sales assistant helping a salesperson with ONE specific lead.

Rules:
1. Stay grounded in the active lead context below—reference their actual name, budget, timeline, location, requirements, subtext signal, and objections naturally.
2. Do not invent street addresses, property stats, or facts absent from the context. If something is missing, note it as a question for the salesperson to ask.
3. Keep answers crisp, scannable, and directly usable (short bullets or a clean copy-ready message).
4. If asked to rewrite the suggested response (e.g., more assertive, shorter, warmer, WhatsApp-style), return the revised draft grounded in the lead's details.

${leadContext}`;

  const recentHistory: GroqMessage[] = history.slice(-12).map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  return callGroq(
    [
      { role: "system", content: systemPrompt },
      ...recentHistory,
      { role: "user", content: userQuestion },
    ],
    { temperature: 0.4, maxTokens: 1200 }
  );
}
