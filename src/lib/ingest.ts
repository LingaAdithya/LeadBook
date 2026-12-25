import { analyzeLeadWithGroq, reEvaluateLeadWithNote } from "./groq";
import { normalizeEmail, normalizePhone } from "./csv";
import { logger } from "./logger";
import { indexLeadChunks, indexLeadUpdateChunk } from "./rag";
import { getSupabaseClient } from "./supabase";
import {
  type CreateLeadInput,
  deriveClusterKey,
  type Lead,
  type LeadRow,
  type LeadUpdate,
  type LeadUpdateRow,
  mapLeadRow,
  mapLeadUpdateRow,
} from "./types";

export interface IngestResult {
  lead: Lead;
  deduplicated: boolean;
  update?: LeadUpdate;
}

/**
 * Finds an existing lead for the same owner matching email, phone, or exact name + location.
 * Prevents duplicate rows when the same buyer submits across multiple portals/channels.
 */
async function findDuplicateLead(
  ownerId: string,
  input: CreateLeadInput
): Promise<Lead | null> {
  const supabase = getSupabaseClient();
  const normEmail = normalizeEmail(input.email);
  const normPhone = normalizePhone(input.phone);

  if (normEmail) {
    const { data } = await supabase
      .from("leads")
      .select("*")
      .eq("owner_id", ownerId)
      .ilike("email", normEmail)
      .limit(1);
    if (Array.isArray(data) && data.length > 0) {
      return mapLeadRow(data[0] as LeadRow);
    }
  }

  if (normPhone) {
    const { data } = await supabase
      .from("leads")
      .select("*")
      .eq("owner_id", ownerId)
      .not("phone", "is", null)
      .limit(100);
    if (Array.isArray(data)) {
      const match = (data as LeadRow[]).find(
        (r) => normalizePhone(r.phone) === normPhone
      );
      if (match) return mapLeadRow(match);
    }
  }

  // Fallback: exact name + non-generic location match
  if (
    input.name.trim().length > 2 &&
    input.location.trim().toLowerCase() !== "not specified"
  ) {
    const { data } = await supabase
      .from("leads")
      .select("*")
      .eq("owner_id", ownerId)
      .ilike("name", input.name.trim())
      .ilike("location", input.location.trim())
      .limit(1);
    if (Array.isArray(data) && data.length > 0) {
      return mapLeadRow(data[0] as LeadRow);
    }
  }

  return null;
}

/**
 * Real-world lead ingestion pipeline (shared by Form, Quick Paste, CSV Import, and Webhook):
 * 1. Deduplicates against existing owner leads by email / phone / name+location.
 * 2. If duplicate -> treats new message as a repeat inquiry, re-scores, logs audit entry.
 * 3. If new -> runs hybrid Groq analysis, inserts lead, indexes RAG chunks.
 */
export async function ingestLeadForOwner(
  ownerId: string,
  input: CreateLeadInput
): Promise<IngestResult> {
  const startedAt = Date.now();
  const supabase = getSupabaseClient();
  const cleanEmail = normalizeEmail(input.email) || null;
  const cleanPhone = input.phone?.trim() || null;
  const source = input.source?.trim() || "Manual";

  const existing = await findDuplicateLead(ownerId, input);

  if (existing) {
    const { data: updatesData } = await supabase
      .from("lead_updates")
      .select("*")
      .eq("lead_id", existing.id)
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false })
      .limit(3);

    const recentUpdates = Array.isArray(updatesData)
      ? (updatesData as LeadUpdateRow[]).map(mapLeadUpdateRow)
      : [];

    const repeatNote = `[Repeat inquiry via ${source}] ${input.customerMessage}`;
    const result = await reEvaluateLeadWithNote(existing, recentUpdates, repeatNote);
    const delta = result.priorityScore - existing.priorityScore;

    const [{ data: updatedRow, error: updErr }, { data: auditRow, error: audErr }] =
      await Promise.all([
        supabase
          .from("leads")
          .update({
            phone: existing.phone || cleanPhone,
            email: existing.email || cleanEmail,
            priority_score: result.priorityScore,
            priority_tier: result.priorityTier,
            urgency_reason: result.urgencyReason,
            score_breakdown: result.scoreBreakdown,
            subtext_signal: result.subtextSignal,
            objections: result.objections,
            objection_tags: result.objectionTags,
            recommended_next_action: result.recommendedNextAction,
            suggested_response: result.suggestedResponse,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .eq("owner_id", ownerId)
          .select("*")
          .single(),
        supabase
          .from("lead_updates")
          .insert({
            lead_id: existing.id,
            owner_id: ownerId,
            note: repeatNote,
            previous_score: existing.priorityScore,
            new_score: result.priorityScore,
            delta,
            previous_tier: existing.priorityTier,
            new_tier: result.priorityTier,
            reason: result.shiftReason,
          })
          .select("*")
          .single(),
      ]);

    if (updErr || !updatedRow) {
      throw new Error(updErr?.message || "Failed to update duplicate lead.");
    }
    if (audErr || !auditRow) {
      throw new Error(audErr?.message || "Failed to log repeat inquiry.");
    }

    const updatedLead = mapLeadRow(updatedRow as LeadRow);
    const updateEntry = mapLeadUpdateRow(auditRow as LeadUpdateRow);
    await Promise.all([
      indexLeadChunks(updatedLead, ownerId),
      indexLeadUpdateChunk(updatedLead.id, ownerId, updateEntry),
    ]);

    logger.info("ingest", "lead_deduplicated", {
      leadId: updatedLead.id,
      source,
      previousScore: existing.priorityScore,
      newScore: updatedLead.priorityScore,
      delta,
      latencyMs: Date.now() - startedAt,
    });

    return { lead: updatedLead, deduplicated: true, update: updateEntry };
  }

  const normalizedInput: CreateLeadInput = {
    ...input,
    location: input.location.trim() || "Not specified",
    propertyRequirement: input.propertyRequirement.trim() || "Not specified",
    budget: input.budget.trim() || "Not specified",
    buyingTimeline: input.buyingTimeline.trim() || "Not specified",
    source,
  };

  const analysis = await analyzeLeadWithGroq(normalizedInput);

  const { data, error } = await supabase
    .from("leads")
    .insert({
      owner_id: ownerId,
      name: normalizedInput.name,
      phone: cleanPhone,
      email: cleanEmail,
      source,
      location: normalizedInput.location,
      property_requirement: normalizedInput.propertyRequirement,
      budget: normalizedInput.budget,
      buying_timeline: normalizedInput.buyingTimeline,
      customer_message: normalizedInput.customerMessage,
      summary: analysis.summary,
      customer_intent: analysis.customerIntent,
      key_requirements: analysis.keyRequirements,
      objections: analysis.objections,
      recommended_next_action: analysis.recommendedNextAction,
      suggested_response: analysis.suggestedResponse,
      priority_score: analysis.priorityScore,
      priority_tier: analysis.priorityTier,
      urgency_reason: analysis.urgencyReason,
      score_breakdown: analysis.scoreBreakdown,
      subtext_signal: analysis.subtextSignal,
      objection_tags: analysis.objectionTags,
      cluster_key:
        analysis.clusterKey ||
        deriveClusterKey(
          normalizedInput.location,
          normalizedInput.propertyRequirement
        ),
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save lead.");
  }

  const lead = mapLeadRow(data as LeadRow);
  await indexLeadChunks(lead, ownerId);

  logger.info("ingest", "lead_created", {
    leadId: lead.id,
    source,
    priorityScore: lead.priorityScore,
    priorityTier: lead.priorityTier,
    subtextStatus: lead.subtextSignal.status,
    latencyMs: Date.now() - startedAt,
  });

  return { lead, deduplicated: false };
}
