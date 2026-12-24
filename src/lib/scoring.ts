import type { PriorityTier, ScoreFactor } from "./types";
import { normalizeObjectionTag } from "./intelligence";

/**
 * Fixed taxonomy allowlist for normalized objection tags so cross-lead
 * playbook stats stay clean and don't fragment into near-duplicates.
 */
export const OBJECTION_TAXONOMY = [
  "high-maintenance-fees",
  "builder-delay-risk",
  "interest-rate-concern",
  "price-vs-resale",
  "budget-gap",
  "loan-pre-approval",
  "property-tax-concern",
  "bidding-war-risk",
  "sunlight-layout",
  "timeline-vague",
  "spouse-approval",
  "distance-to-it-corridor",
  "water-supply-concern",
  "parking-constraint",
] as const;

const TAXONOMY_SET = new Set<string>(OBJECTION_TAXONOMY);

const SEVERE_OBJECTIONS = new Set<string>([
  "budget-gap",
  "timeline-vague",
]);

const MODERATE_OBJECTIONS = new Set<string>([
  "interest-rate-concern",
  "builder-delay-risk",
  "price-vs-resale",
  "loan-pre-approval",
  "spouse-approval",
  "distance-to-it-corridor",
]);

export function clampObjectionTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();

  for (const item of raw) {
    const tag = normalizeObjectionTag(String(item));
    if (!tag || seen.has(tag)) continue;

    // Map near-misses into fixed taxonomy when obvious
    let mapped = tag;
    if (!TAXONOMY_SET.has(mapped)) {
      if (/hoa|maintenance|society-fee/.test(mapped)) {
        mapped = "high-maintenance-fees";
      } else if (/rera|delay|possession|handover/.test(mapped)) {
        mapped = "builder-delay-risk";
      } else if (/rate|emi|mortgage/.test(mapped)) {
        mapped = "interest-rate-concern";
      } else if (/resale|pricing|overpriced|valuation/.test(mapped)) {
        mapped = "price-vs-resale";
      } else if (/budget|afford|expensive|ceiling/.test(mapped)) {
        mapped = "budget-gap";
      } else if (/loan|sanction|pre-approv|bank/.test(mapped)) {
        mapped = "loan-pre-approval";
      } else if (/tax/.test(mapped)) {
        mapped = "property-tax-concern";
      } else if (/bidding|competition/.test(mapped)) {
        mapped = "bidding-war-risk";
      } else if (/sunlight|ventilation|facing|light/.test(mapped)) {
        mapped = "sunlight-layout";
      } else if (/browse|later|bonus|not-sure|no-rush/.test(mapped)) {
        mapped = "timeline-vague";
      } else if (/spouse|wife|husband|family|parents/.test(mapped)) {
        mapped = "spouse-approval";
      } else if (/commute|distance|sarjapur|metro|corridor/.test(mapped)) {
        mapped = "distance-to-it-corridor";
      } else if (/water/.test(mapped)) {
        mapped = "water-supply-concern";
      } else if (/park/.test(mapped)) {
        mapped = "parking-constraint";
      }
    }

    if (!seen.has(mapped)) {
      seen.add(mapped);
      out.push(mapped);
    }
    if (out.length >= 5) break;
  }

  return out;
}

/**
 * Deterministic timeline urgency score (0–35).
 * Immune to prompt injection inside customer_message because it relies
 * primarily on structured buyingTimeline (plus cautious contradiction downgrade).
 */
export function scoreTimelineDeterministic(
  buyingTimeline: string,
  subtextStatus?: "ALIGNED" | "CAUTION" | "MISMATCH"
): { score: number; reason: string } {
  const t = buyingTimeline.toLowerCase();
  let score = 16;
  let reason = `Moderate timeline stated (${buyingTimeline}).`;

  if (/immediate|within\s*(15|20|30)\s*days|< ?30|this month|next month|urgent/.test(t)) {
    score = 33;
    reason = `Immediate horizon (${buyingTimeline}).`;
  } else if (/45\s*days|1\s*[-–to]+\s*2\s*month|6\s*[-–to]+\s*8\s*week|within\s*60/.test(t)) {
    score = 27;
    reason = `Near-term 1–2 month window (${buyingTimeline}).`;
  } else if (/2\s*[-–to]+\s*3\s*month|2\s*[-–to]+\s*4\s*month|within\s*90|3\s*month/.test(t)) {
    score = 21;
    reason = `2–4 month decision window (${buyingTimeline}).`;
  } else if (/3\s*[-–to]+\s*6\s*month|4\s*[-–to]+\s*6\s*month|6\s*month/.test(t)) {
    score = 16;
    reason = `Flexible 3–6 month timeline (${buyingTimeline}).`;
  } else if (/6\s*[-–to]+\s*9|9\s*month|12\+|next year|brows|just looking|exploring/.test(t)) {
    score = 7;
    reason = `Long-horizon or browsing (${buyingTimeline}).`;
  } else if (/asap|deal is right/.test(t)) {
    score = 22;
    reason = `Conditional urgency stated (${buyingTimeline}).`;
  }

  // Cap urgency score when Subtext Radar detects a contradiction (prevents fake "ASAP" inflation)
  if (subtextStatus === "MISMATCH") {
    score = Math.min(score, 12);
    reason = `Capped due to timeline/message mismatch (${buyingTimeline}).`;
  }

  return { score: Math.max(0, Math.min(35, score)), reason };
}

/**
 * Deterministic budget clarity score (0–20).
 */
export function scoreBudgetDeterministic(
  budget: string,
  objectionTags: string[]
): { score: number; reason: string } {
  const b = budget.toLowerCase();
  const hasGap = objectionTags.includes("budget-gap");
  const isVague = /tbd|not sure|maybe|depends|flexible|unknown/.test(b);
  const hasNumeric = /\d/.test(b);
  const hasRange = /[-–to]/.test(b) && hasNumeric;

  let score = 14;
  let reason = `Budget provided (${budget}).`;

  if (isVague || !hasNumeric) {
    score = 7;
    reason = `Uncertain or missing concrete budget (${budget}).`;
  } else if (hasRange) {
    score = 19;
    reason = `Clear budget band stated (${budget}).`;
  } else {
    score = 16;
    reason = `Specific budget ceiling stated (${budget}).`;
  }

  if (hasGap) {
    score = Math.min(score, 8);
    reason = `Budget appears below typical market floor (${budget}).`;
  }

  return { score: Math.max(0, Math.min(20, score)), reason };
}

/**
 * Deterministic objection manageability score (0–15).
 * Higher score = fewer / easier-to-resolve objections.
 */
export function scoreObjectionsDeterministic(
  objectionTags: string[]
): { score: number; reason: string } {
  if (objectionTags.length === 0) {
    return { score: 14, reason: "No major objections flagged." };
  }

  let penalty = 0;
  for (const tag of objectionTags) {
    if (SEVERE_OBJECTIONS.has(tag)) penalty += 4.5;
    else if (MODERATE_OBJECTIONS.has(tag)) penalty += 2.5;
    else penalty += 1.5;
  }

  const score = Math.max(3, Math.min(15, Math.round(15 - penalty)));
  const reason =
    score >= 11
      ? `${objectionTags.length} minor, resolvable concern(s).`
      : score >= 7
        ? `${objectionTags.length} moderate objection(s) need clear framing.`
        : `High-friction objections (${objectionTags.length}) limit near-term close.`;

  return { score, reason };
}

export function deriveTier(score: number): PriorityTier {
  if (score >= 75) return "Hot";
  if (score >= 45) return "Warm";
  return "Cold";
}

/**
 * Combines 3 deterministic factors (70 pts total) with 1 LLM judgment factor (intent, 0–30 pts).
 * Guarantees consistent, non-drifting scoring and limits prompt-injection impact.
 */
export function computeHybridScoreBreakdown(params: {
  buyingTimeline: string;
  budget: string;
  objectionTags: string[];
  intentScore: number;
  intentReason: string;
  subtextStatus?: "ALIGNED" | "CAUTION" | "MISMATCH";
}): {
  priorityScore: number;
  priorityTier: PriorityTier;
  scoreBreakdown: ScoreFactor[];
} {
  const timeline = scoreTimelineDeterministic(
    params.buyingTimeline,
    params.subtextStatus
  );
  const intentClamped = Math.max(
    0,
    Math.min(30, Math.round(Number(params.intentScore) || 0))
  );
  const budget = scoreBudgetDeterministic(params.budget, params.objectionTags);
  const objections = scoreObjectionsDeterministic(params.objectionTags);

  const scoreBreakdown: ScoreFactor[] = [
    {
      key: "timeline",
      label: "Timeline urgency",
      score: timeline.score,
      maxScore: 35,
      reason: timeline.reason,
    },
    {
      key: "intent",
      label: "Intent signals",
      score: intentClamped,
      maxScore: 30,
      reason:
        params.intentReason.trim() ||
        "Assessed from buyer action signals and phrasing.",
    },
    {
      key: "budget",
      label: "Budget clarity",
      score: budget.score,
      maxScore: 20,
      reason: budget.reason,
    },
    {
      key: "objections",
      label: "Objection risk",
      score: objections.score,
      maxScore: 15,
      reason: objections.reason,
    },
  ];

  const priorityScore = Math.max(
    0,
    Math.min(
      100,
      scoreBreakdown.reduce((sum, f) => sum + f.score, 0)
    )
  );

  return {
    priorityScore,
    priorityTier: deriveTier(priorityScore),
    scoreBreakdown,
  };
}
