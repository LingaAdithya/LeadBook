import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { generateClusterBrief } from "@/lib/groq";
import { getSupabaseClient } from "@/lib/supabase";
import {
  ClusterBriefRequestSchema,
  type LeadRow,
  mapLeadRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = ClusterBriefRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide a clusterKey and at least 2 leadIds" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("owner_id", user.id)
      .in("id", parsed.data.leadIds);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const leads = (data as LeadRow[])
      .map(mapLeadRow)
      .sort((a, b) => b.priorityScore - a.priorityScore);

    if (leads.length < 2) {
      return NextResponse.json(
        { error: "Cluster brief requires at least 2 active leads" },
        { status: 400 }
      );
    }

    const brief = await generateClusterBrief(parsed.data.clusterKey, leads);
    return NextResponse.json({ brief });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate cluster brief";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
