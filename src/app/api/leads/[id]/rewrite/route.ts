import { NextRequest, NextResponse } from "next/server";
import { rewriteResponseWithAngle } from "@/lib/groq";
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
      .select("*")
      .single();

    if (updateError || !updatedData) {
      return NextResponse.json(
        { error: updateError?.message || "Failed to save rewritten response" },
        { status: 500 }
      );
    }

    return NextResponse.json({ lead: mapLeadRow(updatedData as LeadRow) });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to rewrite response";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
