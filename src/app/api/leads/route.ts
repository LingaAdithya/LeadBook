import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ingestLeadForOwner } from "@/lib/ingest";
import { getSupabaseClient } from "@/lib/supabase";
import {
  CreateLeadInputSchema,
  type LeadRow,
  mapLeadRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("owner_id", user.id)
      .order("priority_score", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const leads = (data as LeadRow[]).map(mapLeadRow);
    return NextResponse.json({ leads });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch leads";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = CreateLeadInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid lead data",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await ingestLeadForOwner(user.id, parsed.data);

    return NextResponse.json(result, {
      status: result.deduplicated ? 200 : 201,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create and analyze lead";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
