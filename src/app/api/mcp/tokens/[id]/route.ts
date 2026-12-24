import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { getSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  context: { params: { id: string } }
) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const { id } = context.params;
    const supabase = getSupabaseClient();

    const { error } = await supabase
      .from("mcp_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ revoked: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to revoke token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
