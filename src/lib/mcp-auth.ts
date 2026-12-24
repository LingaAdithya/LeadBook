import crypto from "crypto";
import { getSupabaseClient } from "./supabase";

export type McpScope = "read" | "read_write";

export interface VerifiedMcpToken {
  tokenId: string;
  ownerId: string;
  scope: McpScope;
  name: string;
}

export function hashMcpToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateMcpToken(): {
  rawToken: string;
  tokenHash: string;
  tokenPrefix: string;
} {
  const rawToken = `lb_mcp_${crypto.randomBytes(24).toString("base64url")}`;
  return {
    rawToken,
    tokenHash: hashMcpToken(rawToken),
    tokenPrefix: `${rawToken.slice(0, 14)}…`,
  };
}

export async function verifyMcpBearerToken(
  authHeader: string | null
): Promise<VerifiedMcpToken | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken.startsWith("lb_mcp_")) return null;

  const tokenHash = hashMcpToken(rawToken);
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("mcp_tokens")
    .select("id, owner_id, scope, name, revoked_at")
    .eq("token_hash", tokenHash)
    .single();

  if (error || !data || data.revoked_at) return null;

  // Fire-and-forget last_used_at update
  void supabase
    .from("mcp_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);

  return {
    tokenId: data.id,
    ownerId: data.owner_id,
    scope: data.scope as McpScope,
    name: data.name,
  };
}

export async function logMcpAudit(params: {
  ownerId: string;
  tokenId: string;
  toolName: string;
  status: "ok" | "error" | "denied";
  detail?: string;
}): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    await supabase.from("mcp_audit_logs").insert({
      owner_id: params.ownerId,
      token_id: params.tokenId,
      tool_name: params.toolName,
      status: params.status,
      detail: params.detail?.slice(0, 300) ?? null,
    });
  } catch {
    // Audit logging must not crash tool execution
  }
}
