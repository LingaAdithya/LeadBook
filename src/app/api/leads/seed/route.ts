import { NextResponse } from "next/server";
import {
  SEED_LEAD_UPDATES,
  SEED_LEADS,
  SEED_PLAYBOOK_ENTRIES,
} from "@/lib/seed-data";
import { getSupabaseClient } from "@/lib/supabase";
import { type LeadRow, mapLeadRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const supabase = getSupabaseClient();

    const { count, error: countError } = await supabase
      .from("leads")
      .select("*", { count: "exact", head: true });

    if (countError) {
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    if ((count ?? 0) > 0) {
      const { data: existing, error: fetchError } = await supabase
        .from("leads")
        .select("*")
        .order("priority_score", { ascending: false })
        .order("created_at", { ascending: false });

      if (fetchError) {
        return NextResponse.json({ error: fetchError.message }, { status: 500 });
      }

      return NextResponse.json({
        seeded: false,
        message: "Database already contains leads.",
        leads: (existing as LeadRow[]).map(mapLeadRow),
      });
    }

    const { data, error } = await supabase
      .from("leads")
      .insert(SEED_LEADS)
      .select("*");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const insertedRows = data as LeadRow[];
    const idByName = new Map<string, string>();
    for (const row of insertedRows) {
      idByName.set(row.name, row.id);
    }

    // Seed sample audit trail entries & winning angles (best-effort if tables exist)
    const updateInserts = SEED_LEAD_UPDATES.map((u) => {
      const leadId = idByName.get(u.leadName);
      if (!leadId) return null;
      return {
        lead_id: leadId,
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
      tag: p.tag,
      winning_angle: p.winning_angle,
      source_lead_id: p.leadName ? idByName.get(p.leadName) ?? null : null,
    }));

    if (playbookInserts.length > 0) {
      await supabase.from("objection_playbooks").insert(playbookInserts);
    }

    const sorted = insertedRows
      .map(mapLeadRow)
      .sort((a, b) => b.priorityScore - a.priorityScore);

    return NextResponse.json({ seeded: true, leads: sorted }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to seed demo leads";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
