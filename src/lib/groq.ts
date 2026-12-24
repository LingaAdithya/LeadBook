import {
  type ChatMessage,
  type CreateLeadInput,
  type Lead,
  type LeadAnalysis,
  LeadAnalysisSchema,
} from "./types";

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
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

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
    max_tokens: options.maxTokens ?? 1200,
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

const ANALYSIS_SYSTEM_PROMPT = `You are a senior real-estate sales operations analyst.
Analyze the incoming lead and return a crisp JSON object so a salesperson can triage it in under 5 seconds.

Return ONLY valid JSON matching this exact schema (no markdown fences, no extra keys):
{
  "summary": "1-2 concise sentences capturing who the buyer is, what they want, and their readiness.",
  "customerIntent": "Short phrase describing buying intent (e.g., 'Active buyer ready to tour').",
  "keyRequirements": ["3-6 crisp bullet strings of must-haves extracted from the form and message"],
  "objections": ["0-5 concise strings of concerns, hesitations, dealbreakers, or budget/market mismatches"],
  "recommendedNextAction": "One concrete, specific next step with a timeframe (e.g., call/email/tour/nurture).",
  "suggestedResponse": "A warm, natural, ready-to-send reply to the customer directly addressing their requirements and objections.",
  "priorityScore": 0,
  "priorityTier": "Hot" | "Warm" | "Cold",
  "urgencyReason": "One crisp sentence explaining why this score/tier was assigned."
}

Scoring Rubric for priorityScore (integer 0-100):
- Buying timeline urgency (0-35 pts): Immediate / <30 days (30-35), 1-2 months (22-29), 3-6 months (12-21), 6+ months / browsing (0-11).
- Intent & readiness signals (0-30 pts): Pre-approved/cash/relocation/requested tour (24-30), serious comparison/decision window (14-23), vague/passive inquiry (0-13).
- Budget & requirement clarity (0-20 pts): Clear realistic budget & specs (15-20), somewhat flexible (8-14), vague/unrealistic mismatch (0-7).
- Objection manageability (0-15 pts): Minor/solvable concerns (11-15), moderate hurdles like rate sensitivity (6-10), major dealbreaker/budget gap (0-5).

Tier mapping:
- "Hot": 75-100
- "Warm": 45-74
- "Cold": 0-44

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
    { jsonMode: true, temperature: 0.2, maxTokens: 1000 }
  );

  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  const score = Math.max(
    0,
    Math.min(100, Math.round(Number(parsed.priorityScore) || 0))
  );
  const derivedTier = score >= 75 ? "Hot" : score >= 45 ? "Warm" : "Cold";

  return LeadAnalysisSchema.parse({
    ...parsed,
    priorityScore: score,
    priorityTier:
      parsed.priorityTier === "Hot" ||
      parsed.priorityTier === "Warm" ||
      parsed.priorityTier === "Cold"
        ? parsed.priorityTier
        : derivedTier,
    keyRequirements: Array.isArray(parsed.keyRequirements)
      ? parsed.keyRequirements.map(String).filter(Boolean).slice(0, 8)
      : [input.propertyRequirement],
    objections: Array.isArray(parsed.objections)
      ? parsed.objections.map(String).filter(Boolean).slice(0, 8)
      : [],
  });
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

Original Customer Message:
"""
${lead.customerMessage}
"""

Analysis:
- Summary: ${lead.summary}
- Customer Intent: ${lead.customerIntent}
- Key Requirements: ${lead.keyRequirements.join(" | ")}
- Objections / Concerns: ${lead.objections.length > 0 ? lead.objections.join(" | ") : "None flagged"}
- Recommended Next Action: ${lead.recommendedNextAction}
- Current Suggested Response:
"""
${lead.suggestedResponse}
"""
===========================`.trim();

  const systemPrompt = `You are a practical real-estate sales assistant helping a salesperson with ONE specific lead.

Rules:
1. Stay grounded in the active lead context below—reference their actual name, budget, timeline, location, requirements, and objections naturally.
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
    { temperature: 0.4, maxTokens: 900 }
  );
}
