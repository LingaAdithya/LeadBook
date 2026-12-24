import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { chatAboutLeadWithGroq } from "@/lib/groq";
import { retrieveLeadContext } from "@/lib/rag";
import { getSupabaseClient } from "@/lib/supabase";
import {
  ChatRequestSchema,
  type LeadMessageRow,
  type LeadRow,
  mapLeadRow,
  mapMessageRow,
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
    const parsed = ChatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();

    const [
      { data: leadData, error: leadError },
      { data: historyData, error: historyError },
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
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

    if (leadError || !leadData) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (historyError) {
      return NextResponse.json(
        { error: historyError.message },
        { status: 500 }
      );
    }

    const lead = mapLeadRow(leadData as LeadRow);
    const history = (historyData as LeadMessageRow[])
      .map(mapMessageRow)
      .reverse();

    // Retrieve only top 4 relevant context chunks (strictly scoped by owner_id + lead_id)
    const { chunks, sources } = await retrieveLeadContext({
      lead,
      ownerId: user.id,
      query: parsed.data.message,
      limit: 4,
    });

    const { data: userMsgData, error: userInsertError } = await supabase
      .from("lead_messages")
      .insert({
        lead_id: id,
        owner_id: user.id,
        role: "user",
        content: parsed.data.message,
      })
      .select("*")
      .single();

    if (userInsertError || !userMsgData) {
      return NextResponse.json(
        { error: userInsertError?.message || "Failed to save user message" },
        { status: 500 }
      );
    }

    const replyText = await chatAboutLeadWithGroq({
      lead,
      retrievedChunks: chunks,
      history,
      userQuestion: parsed.data.message,
    });

    const { data: assistantMsgData, error: assistantInsertError } =
      await supabase
        .from("lead_messages")
        .insert({
          lead_id: id,
          owner_id: user.id,
          role: "assistant",
          content: replyText,
        })
        .select("*")
        .single();

    if (assistantInsertError || !assistantMsgData) {
      return NextResponse.json(
        {
          error:
            assistantInsertError?.message ||
            "Failed to save assistant message",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      userMessage: mapMessageRow(userMsgData as LeadMessageRow),
      assistantMessage: mapMessageRow(assistantMsgData as LeadMessageRow),
      sources,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate reply";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
