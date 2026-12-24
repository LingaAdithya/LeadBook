import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { analyzeLeadWithGroq } from "@/lib/groq";
import { indexLeadChunks } from "@/lib/rag";
import { getSupabaseClient } from "@/lib/supabase";
import {
  CreateLeadInputSchema,
  deriveClusterKey,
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
          error: "Invalid lead data",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const analysis = await analyzeLeadWithGroq(input);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("leads")
      .insert({
        owner_id: user.id,
        name: input.name,
        location: input.location,
        property_requirement: input.propertyRequirement,
        budget: input.budget,
        buying_timeline: input.buyingTimeline,
        customer_message: input.customerMessage,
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
          deriveClusterKey(input.location, input.propertyRequirement),
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const lead = mapLeadRow(data as LeadRow);
    // Index compact chunks for RAG retrieval (best-effort)
    await indexLeadChunks(lead, user.id);

    return NextResponse.json({ lead }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create and analyze lead";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
