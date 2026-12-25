import { z } from "zod";

export const PriorityTierSchema = z.enum(["Hot", "Warm", "Cold"]);
export type PriorityTier = z.infer<typeof PriorityTierSchema>;

export const SubtextStatusSchema = z.enum(["ALIGNED", "CAUTION", "MISMATCH"]);
export type SubtextStatus = z.infer<typeof SubtextStatusSchema>;

export const ScoreFactorSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  score: z.number().int().min(0),
  maxScore: z.number().int().min(1),
  reason: z.string().min(1),
});
export type ScoreFactor = z.infer<typeof ScoreFactorSchema>;

export const SubtextSignalSchema = z.object({
  status: SubtextStatusSchema,
  stated: z.string(),
  observed: z.string(),
  verdict: z.string(),
});
export type SubtextSignal = z.infer<typeof SubtextSignalSchema>;

export const CreateLeadInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  phone: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().max(160).optional().default(""),
  source: z.string().trim().max(60).optional().default("Manual"),
  location: z.string().trim().max(160).optional().default("Not specified"),
  propertyRequirement: z
    .string()
    .trim()
    .max(240)
    .optional()
    .default("Not specified"),
  budget: z.string().trim().max(120).optional().default("Not specified"),
  buyingTimeline: z
    .string()
    .trim()
    .max(120)
    .optional()
    .default("Not specified"),
  customerMessage: z
    .string()
    .trim()
    .min(5, "Please provide a brief customer message or transcript")
    .max(5000),
});
export type CreateLeadInput = z.infer<typeof CreateLeadInputSchema>;

export const LeadAnalysisSchema = z.object({
  summary: z.string().min(1),
  customerIntent: z.string().min(1),
  keyRequirements: z.array(z.string().min(1)).min(1).max(8),
  objections: z.array(z.string().min(1)).max(8),
  recommendedNextAction: z.string().min(1),
  suggestedResponse: z.string().min(1),
  priorityScore: z.number().int().min(0).max(100),
  priorityTier: PriorityTierSchema,
  urgencyReason: z.string().min(1),
  scoreBreakdown: z.array(ScoreFactorSchema).default([]),
  subtextSignal: SubtextSignalSchema.default({
    status: "ALIGNED",
    stated: "",
    observed: "",
    verdict: "",
  }),
  objectionTags: z.array(z.string().min(1)).max(6).default([]),
  clusterKey: z.string().optional(),
});
export type LeadAnalysis = z.infer<typeof LeadAnalysisSchema>;

export interface Lead {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  source: string;
  location: string;
  propertyRequirement: string;
  budget: string;
  buyingTimeline: string;
  customerMessage: string;
  summary: string;
  customerIntent: string;
  keyRequirements: string[];
  objections: string[];
  recommendedNextAction: string;
  suggestedResponse: string;
  priorityScore: number;
  priorityTier: PriorityTier;
  urgencyReason: string;
  scoreBreakdown: ScoreFactor[];
  subtextSignal: SubtextSignal;
  objectionTags: string[];
  clusterKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  leadId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface LeadUpdate {
  id: string;
  leadId: string;
  note: string;
  previousScore: number;
  newScore: number;
  delta: number;
  previousTier: PriorityTier;
  newTier: PriorityTier;
  reason: string;
  createdAt: string;
}

export interface ObjectionPlaybookEntry {
  id: string;
  tag: string;
  winningAngle: string;
  sourceLeadId: string | null;
  createdAt: string;
}

export interface ObjectionStat {
  tag: string;
  label: string;
  count: number;
  leadIds: string[];
  leadNames: string[];
  defaultCounterFrame: string;
  winningAngles: ObjectionPlaybookEntry[];
}

export interface ClusterBrief {
  pricingBenchmarks: string;
  commonObjections: string[];
  talkingPoints: string[];
}

export interface LeadCluster {
  clusterKey: string;
  leads: Lead[];
  commonObjectionTags: string[];
  hotCount: number;
  warmCount: number;
}

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export const LogLeadUpdateSchema = z.object({
  note: z
    .string()
    .trim()
    .min(5, "Enter a brief call note or update")
    .max(2000),
});

export const SaveWinningAngleSchema = z.object({
  tag: z.string().trim().min(1, "Objection tag is required").max(80),
  winningAngle: z
    .string()
    .trim()
    .min(10, "Winning angle is too short")
    .max(2000),
  sourceLeadId: z.string().uuid().optional().nullable(),
});

export const RewriteResponseSchema = z.object({
  objectionTag: z.string().trim().min(1).max(80),
  angle: z.string().trim().min(5).max(2000),
});

export const ClusterBriefRequestSchema = z.object({
  clusterKey: z.string().trim().min(1).max(120),
  leadIds: z.array(z.string().uuid()).min(2).max(20),
});

export interface LeadRow {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  source?: string | null;
  location: string;
  property_requirement: string;
  budget: string;
  buying_timeline: string;
  customer_message: string;
  summary: string;
  customer_intent: string;
  key_requirements: string[];
  objections: string[];
  recommended_next_action: string;
  suggested_response: string;
  priority_score: number;
  priority_tier: PriorityTier;
  urgency_reason: string;
  score_breakdown?: ScoreFactor[] | null;
  subtext_signal?: SubtextSignal | null;
  objection_tags?: string[] | null;
  cluster_key?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface LeadMessageRow {
  id: string;
  lead_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface LeadUpdateRow {
  id: string;
  lead_id: string;
  note: string;
  previous_score: number;
  new_score: number;
  delta: number;
  previous_tier: PriorityTier;
  new_tier: PriorityTier;
  reason: string;
  created_at: string;
}

export interface ObjectionPlaybookRow {
  id: string;
  tag: string;
  winning_angle: string;
  source_lead_id: string | null;
  created_at: string;
}

const DEFAULT_SUBTEXT: SubtextSignal = {
  status: "ALIGNED",
  stated: "",
  observed: "",
  verdict: "Messaging aligns with stated timeline and requirement.",
};

export function deriveClusterKey(
  location: string,
  propertyRequirement: string
): string {
  const area = location.split(",")[0].split("(")[0].split("/")[0].trim();
  const reqLower = propertyRequirement.toLowerCase();

  let propType = "Property";
  if (/\b4\s?(bhk|br|bed)\b/.test(reqLower)) propType = "4BHK";
  else if (/\b3\s?(bhk|br|bed)\b/.test(reqLower)) propType = "3BHK";
  else if (/\b2\s?(bhk|br|bed)\b/.test(reqLower)) propType = "2BHK";
  else if (/\b1\s?(bhk|br|bed)\b/.test(reqLower)) propType = "1BHK";
  else if (/villa|row house/.test(reqLower)) propType = "Villa";
  else if (/condo/.test(reqLower)) propType = "Condo";
  else if (/townhouse/.test(reqLower)) propType = "Townhouse";
  else if (/plot|land/.test(reqLower)) propType = "Plot";
  else if (/apartment|flat/.test(reqLower)) propType = "Apartment";

  return `${area || "General"} • ${propType}`;
}

export function mapLeadRow(row: LeadRow): Lead {
  const subtextRaw = row.subtext_signal;
  const subtext: SubtextSignal =
    subtextRaw &&
    (subtextRaw.status === "ALIGNED" ||
      subtextRaw.status === "CAUTION" ||
      subtextRaw.status === "MISMATCH")
      ? subtextRaw
      : DEFAULT_SUBTEXT;

  return {
    id: row.id,
    name: row.name,
    phone: row.phone || null,
    email: row.email || null,
    source: row.source || "Manual",
    location: row.location,
    propertyRequirement: row.property_requirement,
    budget: row.budget,
    buyingTimeline: row.buying_timeline,
    customerMessage: row.customer_message,
    summary: row.summary,
    customerIntent: row.customer_intent,
    keyRequirements: Array.isArray(row.key_requirements)
      ? row.key_requirements
      : [],
    objections: Array.isArray(row.objections) ? row.objections : [],
    recommendedNextAction: row.recommended_next_action,
    suggestedResponse: row.suggested_response,
    priorityScore: row.priority_score,
    priorityTier: row.priority_tier,
    urgencyReason: row.urgency_reason,
    scoreBreakdown: Array.isArray(row.score_breakdown)
      ? row.score_breakdown
      : [],
    subtextSignal: subtext,
    objectionTags: Array.isArray(row.objection_tags) ? row.objection_tags : [],
    clusterKey:
      row.cluster_key && row.cluster_key.trim().length > 0
        ? row.cluster_key.trim()
        : deriveClusterKey(row.location, row.property_requirement),
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

export function mapMessageRow(row: LeadMessageRow): ChatMessage {
  return {
    id: row.id,
    leadId: row.lead_id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
  };
}

export function mapLeadUpdateRow(row: LeadUpdateRow): LeadUpdate {
  return {
    id: row.id,
    leadId: row.lead_id,
    note: row.note,
    previousScore: row.previous_score,
    newScore: row.new_score,
    delta: row.delta,
    previousTier: row.previous_tier,
    newTier: row.new_tier,
    reason: row.reason,
    createdAt: row.created_at,
  };
}

export function mapPlaybookRow(
  row: ObjectionPlaybookRow
): ObjectionPlaybookEntry {
  return {
    id: row.id,
    tag: row.tag,
    winningAngle: row.winning_angle,
    sourceLeadId: row.source_lead_id,
    createdAt: row.created_at,
  };
}
