import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { generateMcpToken } from "@/lib/mcp-auth";
import { getSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const CreateTokenSchema = z.object({
  name: z.string().trim().min(1, "Token name is required").max(80),
  scope: z.enum(["read", "read_write"]).default("read"),
});

export async function GET() {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("mcp_tokens")
      .select("id, name, token_prefix, scope, last_used_at, revoked_at, created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ tokens: data || [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load MCP tokens";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = CreateTokenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid token request" },
        { status: 400 }
      );
    }

    const { rawToken, tokenHash, tokenPrefix } = generateMcpToken();
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("mcp_tokens")
      .insert({
        owner_id: user.id,
        name: parsed.data.name,
        token_hash: tokenHash,
        token_prefix: tokenPrefix,
        scope: parsed.data.scope,
      })
      .select("id, name, token_prefix, scope, last_used_at, revoked_at, created_at")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to create token" },
        { status: 500 }
      );
    }

    // Raw token is returned ONCE on creation — never stored or returned again
    return NextResponse.json({ token: data, rawToken }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create MCP token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
