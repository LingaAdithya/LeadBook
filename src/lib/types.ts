import { z } from "zod";

export const PriorityTierSchema = z.enum(["Hot", "Warm", "Cold"]);
export type PriorityTier = z.infer<typeof PriorityTierSchema>;

export const CreateLeadInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  location: z.string().trim().min(1, "Location is required").max(160),
  propertyRequirement: z
    .string()
    .trim()
    .min(1, "Property requirement is required")
    .max(240),
  budget: z.string().trim().min(1, "Budget is required").max(120),
  buyingTimeline: z
    .string()
    .trim()
    .min(1, "Buying timeline is required")
    .max(120),
  customerMessage: z
    .string()
    .trim()
    .min(10, "Please provide a brief customer message or transcript")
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
});
export type LeadAnalysis = z.infer<typeof LeadAnalysisSchema>;

export interface Lead {
  id: string;
  name: string;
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
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  leadId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export interface LeadRow {
  id: string;
  name: string;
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
  created_at: string;
}

export interface LeadMessageRow {
  id: string;
  lead_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export function mapLeadRow(row: LeadRow): Lead {
  return {
    id: row.id,
    name: row.name,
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
    createdAt: row.created_at,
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
