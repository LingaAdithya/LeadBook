import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { rewriteResponseWithAngle } from "@/lib/groq";
import { indexLeadChunks } from "@/lib/rag";
import { getSupabaseClient } from "@/lib/supabase";
import {
  type LeadRow,
  mapLeadRow,
  RewriteResponseSchema,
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
    const parsed = RewriteResponseSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid rewrite request" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data: leadData, error: leadError } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .eq("owner_id", user.id)
      .single();

    if (leadError || !leadData) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const lead = mapLeadRow(leadData as LeadRow);
    const rewritten = await rewriteResponseWithAngle(
      lead,
      parsed.data.objectionTag,
      parsed.data.angle
    );

    const { data: updatedData, error: updateError } = await supabase
      .from("leads")
      .update({
        suggested_response: rewritten.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("owner_id", user.id)
      .select("*")
      .single();

    if (updateError || !updatedData) {
      return NextResponse.json(
        { error: updateError?.message || "Failed to save rewritten response" },
        { status: 500 }
      );
    }

    const updatedLead = mapLeadRow(updatedData as LeadRow);
    await indexLeadChunks(updatedLead, user.id);

    return NextResponse.json({ lead: updatedLead });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to rewrite response";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
