import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { indexLeadChunks } from "@/lib/rag";
import {
  SEED_LEAD_UPDATES,
  SEED_LEADS,
  SEED_PLAYBOOK_ENTRIES,
} from "@/lib/seed-data";
import { getSupabaseClient } from "@/lib/supabase";
import { type LeadRow, mapLeadRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST() {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const supabase = getSupabaseClient();

    const { count, error: countError } = await supabase
      .from("leads")
      .select("*", { count: "exact", head: true })
      .eq("owner_id", user.id);

    if (countError) {
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    if ((count ?? 0) > 0) {
      const { data: existing, error: fetchError } = await supabase
        .from("leads")
        .select("*")
        .eq("owner_id", user.id)
        .order("priority_score", { ascending: false })
        .order("created_at", { ascending: false });

      if (fetchError) {
        return NextResponse.json({ error: fetchError.message }, { status: 500 });
      }

      return NextResponse.json({
        seeded: false,
        message: "Workspace already contains leads.",
        leads: (existing as LeadRow[]).map(mapLeadRow),
      });
    }

    const ownedLeads = SEED_LEADS.map((lead) => ({
      ...lead,
      owner_id: user.id,
    }));

    const { data, error } = await supabase
      .from("leads")
      .insert(ownedLeads)
      .select("*");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const insertedRows = data as LeadRow[];
    const idByName = new Map<string, string>();
    for (const row of insertedRows) {
      idByName.set(row.name, row.id);
    }

    const updateInserts = SEED_LEAD_UPDATES.map((u) => {
      const leadId = idByName.get(u.leadName);
      if (!leadId) return null;
      return {
        lead_id: leadId,
        owner_id: user.id,
        note: u.note,
        previous_score: u.previous_score,
        new_score: u.new_score,
        delta: u.delta,
        previous_tier: u.previous_tier,
        new_tier: u.new_tier,
        reason: u.reason,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    if (updateInserts.length > 0) {
      await supabase.from("lead_updates").insert(updateInserts);
    }

    const playbookInserts = SEED_PLAYBOOK_ENTRIES.map((p) => ({
      owner_id: user.id,
      tag: p.tag,
      winning_angle: p.winning_angle,
      source_lead_id: p.leadName ? idByName.get(p.leadName) ?? null : null,
    }));

    if (playbookInserts.length > 0) {
      await supabase.from("objection_playbooks").insert(playbookInserts);
    }

    const mapped = insertedRows
      .map(mapLeadRow)
      .sort((a, b) => b.priorityScore - a.priorityScore);

    await Promise.all(mapped.map((l) => indexLeadChunks(l, user.id)));

    return NextResponse.json({ seeded: true, leads: mapped }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to seed demo leads";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
