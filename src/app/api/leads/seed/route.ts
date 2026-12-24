import { NextResponse } from "next/server";
import { SEED_LEADS } from "@/lib/seed-data";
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

    const sorted = (data as LeadRow[])
      .map(mapLeadRow)
      .sort((a, b) => b.priorityScore - a.priorityScore);

    return NextResponse.json({ seeded: true, leads: sorted }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to seed demo leads";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
