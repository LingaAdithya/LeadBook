import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { getSupabaseClient } from "@/lib/supabase";
import {
  type LeadMessageRow,
  type LeadRow,
  type LeadUpdateRow,
  mapLeadRow,
  mapLeadUpdateRow,
  mapMessageRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: { id: string } }
) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const { id } = context.params;
    const supabase = getSupabaseClient();

    const [
      { data: leadData, error: leadError },
      { data: msgData, error: msgError },
      { data: updateData },
    ] = await Promise.all([
      supabase
        .from("leads")
        .select("*")
        .eq("id", id)
        .eq("owner_id", user.id)
        .single(),
      supabase
        .from("lead_messages")
        .select("*")
        .eq("lead_id", id)
        .eq("owner_id", user.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("lead_updates")
        .select("*")
        .eq("lead_id", id)
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    if (leadError || !leadData) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (msgError) {
      return NextResponse.json({ error: msgError.message }, { status: 500 });
    }

    return NextResponse.json({
      lead: mapLeadRow(leadData as LeadRow),
      messages: (msgData as LeadMessageRow[]).map(mapMessageRow),
      updates: Array.isArray(updateData)
        ? (updateData as LeadUpdateRow[]).map(mapLeadUpdateRow)
        : [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch lead details";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: { id: string } }
) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const { id } = context.params;
    const supabase = getSupabaseClient();

    const { error } = await supabase
      .from("leads")
      .delete()
      .eq("id", id)
      .eq("owner_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete lead";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
