import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { reEvaluateLeadWithNote } from "@/lib/groq";
import { indexLeadChunks, indexLeadUpdateChunk } from "@/lib/rag";
import { getSupabaseClient } from "@/lib/supabase";
import {
  type LeadRow,
  type LeadUpdateRow,
  LogLeadUpdateSchema,
  mapLeadRow,
  mapLeadUpdateRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: { id: string } }
) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const { id } = context.params;
    const body = await req.json();
    const parsed = LogLeadUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update note" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();

    const [{ data: leadData, error: leadError }, { data: updatesData }] =
      await Promise.all([
        supabase
          .from("leads")
          .select("*")
          .eq("id", id)
          .eq("owner_id", user.id)
          .single(),
        supabase
          .from("lead_updates")
          .select("*")
          .eq("lead_id", id)
          .eq("owner_id", user.id)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

    if (leadError || !leadData) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const currentLead = mapLeadRow(leadData as LeadRow);
    const recentUpdates = Array.isArray(updatesData)
      ? (updatesData as LeadUpdateRow[]).map(mapLeadUpdateRow)
      : [];

    const result = await reEvaluateLeadWithNote(
      currentLead,
      recentUpdates,
      parsed.data.note
    );

    const delta = result.priorityScore - currentLead.priorityScore;

    const [
      { data: updatedLeadData, error: updateLeadError },
      { data: auditData, error: auditError },
    ] = await Promise.all([
      supabase
        .from("leads")
        .update({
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
        .eq("id", id)
        .eq("owner_id", user.id)
        .select("*")
        .single(),
      supabase
        .from("lead_updates")
        .insert({
          lead_id: id,
          owner_id: user.id,
          note: parsed.data.note,
          previous_score: currentLead.priorityScore,
          new_score: result.priorityScore,
          delta,
          previous_tier: currentLead.priorityTier,
          new_tier: result.priorityTier,
          reason: result.shiftReason,
        })
        .select("*")
        .single(),
    ]);

    if (updateLeadError || !updatedLeadData) {
      return NextResponse.json(
        { error: updateLeadError?.message || "Failed to update lead" },
        { status: 500 }
      );
    }

    if (auditError || !auditData) {
      return NextResponse.json(
        { error: auditError?.message || "Failed to save audit trail entry" },
        { status: 500 }
      );
    }

    const updatedLead = mapLeadRow(updatedLeadData as LeadRow);
    const updateEntry = mapLeadUpdateRow(auditData as LeadUpdateRow);

    await Promise.all([
      indexLeadChunks(updatedLead, user.id),
      indexLeadUpdateChunk(updatedLead.id, user.id, updateEntry),
    ]);

    return NextResponse.json({
      lead: updatedLead,
      update: updateEntry,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to re-evaluate lead";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
