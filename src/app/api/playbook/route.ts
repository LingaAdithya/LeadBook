import { NextRequest, NextResponse } from "next/server";
import { normalizeObjectionTag } from "@/lib/intelligence";
import { getSupabaseClient } from "@/lib/supabase";
import {
  mapPlaybookRow,
  type ObjectionPlaybookRow,
  SaveWinningAngleSchema,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("objection_playbooks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      entries: (data as ObjectionPlaybookRow[]).map(mapPlaybookRow),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load objection playbook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SaveWinningAngleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid playbook entry" },
        { status: 400 }
      );
    }

    const tag = normalizeObjectionTag(parsed.data.tag);
    if (!tag) {
      return NextResponse.json(
        { error: "Please provide a valid objection tag" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("objection_playbooks")
      .insert({
        tag,
        winning_angle: parsed.data.winningAngle,
        source_lead_id: parsed.data.sourceLeadId ?? null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to save winning angle" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { entry: mapPlaybookRow(data as ObjectionPlaybookRow) },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save winning angle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
