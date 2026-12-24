import { NextRequest, NextResponse } from "next/server";
import { reEvaluateLeadWithNote } from "@/lib/groq";
import {
  buildLeadClusters,
  computeObjectionStats,
  normalizeObjectionTag,
} from "@/lib/intelligence";
import { logMcpAudit, verifyMcpBearerToken } from "@/lib/mcp-auth";
import {
  indexLeadChunks,
  indexLeadUpdateChunk,
  retrieveLeadContext,
} from "@/lib/rag";
import { getSupabaseClient } from "@/lib/supabase";
import {
  type LeadRow,
  type LeadUpdateRow,
  mapLeadRow,
  mapLeadUpdateRow,
  mapPlaybookRow,
  type ObjectionPlaybookRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const MCP_TOOLS = [
  {
    name: "list_leads",
    description:
      "List prioritized leads in your workspace (sorted by priority score desc).",
    inputSchema: {
      type: "object",
      properties: {
        tier: { type: "string", enum: ["Hot", "Warm", "Cold"] },
        limit: { type: "number", default: 20 },
      },
    },
  },
  {
    name: "get_lead_brief",
    description:
      "Fetch the structured brief, score breakdown, subtext radar, and objections for one lead.",
    inputSchema: {
      type: "object",
      required: ["leadId"],
      properties: {
        leadId: { type: "string" },
      },
    },
  },
  {
    name: "search_lead_context",
    description:
      "Run scoped RAG retrieval on one lead's inquiry, call notes, objections, and matching playbook wins.",
    inputSchema: {
      type: "object",
      required: ["leadId", "query"],
      properties: {
        leadId: { type: "string" },
        query: { type: "string" },
      },
    },
  },
  {
    name: "get_objection_playbook",
    description:
      "Return recurring objection tag frequencies and saved winning angles across your pipeline.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_call_sprint_clusters",
    description:
      "Return active Hot and Warm leads grouped by Location • Property Type for back-to-back calls.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "log_lead_update",
    description:
      "[read_write] Log a raw call note on a lead, re-evaluate score/tier/action/reply, and append to audit trail.",
    inputSchema: {
      type: "object",
      required: ["leadId", "note"],
      properties: {
        leadId: { type: "string" },
        note: { type: "string" },
      },
    },
  },
  {
    name: "save_winning_angle",
    description:
      "[read_write] Save a proven reply or counter-frame under a normalized objection tag.",
    inputSchema: {
      type: "object",
      required: ["tag", "winningAngle"],
      properties: {
        tag: { type: "string" },
        winningAngle: { type: "string" },
        sourceLeadId: { type: "string" },
      },
    },
  },
];

const WRITE_TOOLS = new Set(["log_lead_update", "save_winning_angle"]);

function jsonRpcOk(id: string | number | null, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id, result });
}

function jsonRpcErr(
  id: string | number | null,
  code: number,
  message: string,
  status = 200
) {
  return NextResponse.json(
    { jsonrpc: "2.0", id, error: { code, message } },
    { status }
  );
}

export async function POST(req: NextRequest) {
  const verified = await verifyMcpBearerToken(req.headers.get("authorization"));
  if (!verified) {
    return jsonRpcErr(null, -32001, "Invalid or revoked MCP Bearer token.", 401);
  }

  let body: {
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  };

  try {
    body = await req.json();
  } catch {
    return jsonRpcErr(null, -32700, "Invalid JSON payload.", 400);
  }

  const id = body.id ?? null;
  const method = body.method;

  if (method === "initialize") {
    return jsonRpcOk(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "leadbook-mcp", version: "1.0.0" },
    });
  }

  if (method === "tools/list") {
    const allowedTools =
      verified.scope === "read_write"
        ? MCP_TOOLS
        : MCP_TOOLS.filter((t) => !WRITE_TOOLS.has(t.name));
    return jsonRpcOk(id, { tools: allowedTools });
  }

  if (method !== "tools/call") {
    return jsonRpcErr(id, -32601, `Unsupported method: ${String(method)}`);
  }

  const toolName = String(body.params?.name || "");
  const args = (body.params?.arguments || {}) as Record<string, unknown>;

  if (WRITE_TOOLS.has(toolName) && verified.scope !== "read_write") {
    await logMcpAudit({
      ownerId: verified.ownerId,
      tokenId: verified.tokenId,
      toolName,
      status: "denied",
      detail: "Token has read-only scope.",
    });
    return jsonRpcErr(
      id,
      -32003,
      `Permission denied: token "${verified.name}" is read-only.`,
      403
    );
  }

  const supabase = getSupabaseClient();

  try {
    let payload: unknown;

    if (toolName === "list_leads") {
      const limit = Math.max(1, Math.min(50, Number(args.limit) || 20));
      let q = supabase
        .from("leads")
        .select("*")
        .eq("owner_id", verified.ownerId)
        .order("priority_score", { ascending: false })
        .limit(limit);

      if (
        args.tier === "Hot" ||
        args.tier === "Warm" ||
        args.tier === "Cold"
      ) {
        q = q.eq("priority_tier", args.tier);
      }

      const { data, error } = await q;
      if (error) throw new Error(error.message);

      payload = (data as LeadRow[]).map((r) => ({
        id: r.id,
        name: r.name,
        location: r.location,
        budget: r.budget,
        buyingTimeline: r.buying_timeline,
        priorityScore: r.priority_score,
        priorityTier: r.priority_tier,
        subtextStatus: r.subtext_signal?.status || "ALIGNED",
        clusterKey: r.cluster_key,
        recommendedNextAction: r.recommended_next_action,
      }));
    } else if (toolName === "get_lead_brief") {
      const leadId = String(args.leadId || "");
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("id", leadId)
        .eq("owner_id", verified.ownerId)
        .single();
      if (error || !data) throw new Error("Lead not found.");
      payload = mapLeadRow(data as LeadRow);
    } else if (toolName === "search_lead_context") {
      const leadId = String(args.leadId || "");
      const query = String(args.query || "");
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("id", leadId)
        .eq("owner_id", verified.ownerId)
        .single();
      if (error || !data) throw new Error("Lead not found.");
      const lead = mapLeadRow(data as LeadRow);
      payload = await retrieveLeadContext({
        lead,
        ownerId: verified.ownerId,
        query,
        limit: 4,
      });
    } else if (toolName === "get_objection_playbook") {
      const [{ data: leadsData }, { data: pbData }] = await Promise.all([
        supabase
          .from("leads")
          .select("*")
          .eq("owner_id", verified.ownerId),
        supabase
          .from("objection_playbooks")
          .select("*")
          .eq("owner_id", verified.ownerId)
          .order("created_at", { ascending: false }),
      ]);
      const leads = Array.isArray(leadsData)
        ? (leadsData as LeadRow[]).map(mapLeadRow)
        : [];
      const entries = Array.isArray(pbData)
        ? (pbData as ObjectionPlaybookRow[]).map(mapPlaybookRow)
        : [];
      payload = computeObjectionStats(leads, entries);
    } else if (toolName === "get_call_sprint_clusters") {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("owner_id", verified.ownerId);
      if (error) throw new Error(error.message);
      const leads = (data as LeadRow[]).map(mapLeadRow);
      payload = buildLeadClusters(leads).map((c) => ({
        clusterKey: c.clusterKey,
        hotCount: c.hotCount,
        warmCount: c.warmCount,
        commonObjectionTags: c.commonObjectionTags,
        leads: c.leads.map((l) => ({
          id: l.id,
          name: l.name,
          score: l.priorityScore,
          tier: l.priorityTier,
          budget: l.budget,
        })),
      }));
    } else if (toolName === "log_lead_update") {
      const leadId = String(args.leadId || "");
      const note = String(args.note || "").trim();
      if (note.length < 5) throw new Error("Note must be at least 5 characters.");

      const [{ data: leadData, error: leadErr }, { data: updatesData }] =
        await Promise.all([
          supabase
            .from("leads")
            .select("*")
            .eq("id", leadId)
            .eq("owner_id", verified.ownerId)
            .single(),
          supabase
            .from("lead_updates")
            .select("*")
            .eq("lead_id", leadId)
            .eq("owner_id", verified.ownerId)
            .order("created_at", { ascending: false })
            .limit(3),
        ]);
      if (leadErr || !leadData) throw new Error("Lead not found.");

      const currentLead = mapLeadRow(leadData as LeadRow);
      const recentUpdates = Array.isArray(updatesData)
        ? (updatesData as LeadUpdateRow[]).map(mapLeadUpdateRow)
        : [];

      const result = await reEvaluateLeadWithNote(currentLead, recentUpdates, note);
      const delta = result.priorityScore - currentLead.priorityScore;

      const [{ data: updatedLeadData }, { data: auditData }] = await Promise.all([
        supabase
          .from("leads")
          .update({
            priority_score: result.priorityScore,
            priority_tier: result.priorityTier,
            urgency_reason: result.urgencyReason,
            score_breakdown: result.scoreBreakdown,
            subtext_signal: result.subtextSignal,
            objections: result.objections,
            objection_tags: result.objectionTags,
            recommended_next_action: result.recommendedNextAction,
            suggested_response: result.suggestedResponse,
            updated_at: new Date().toISOString(),
          })
          .eq("id", leadId)
          .eq("owner_id", verified.ownerId)
          .select("*")
          .single(),
        supabase
          .from("lead_updates")
          .insert({
            lead_id: leadId,
            owner_id: verified.ownerId,
            note,
            previous_score: currentLead.priorityScore,
            new_score: result.priorityScore,
            delta,
            previous_tier: currentLead.priorityTier,
            new_tier: result.priorityTier,
            reason: result.shiftReason,
          })
          .select("*")
          .single(),
      ]);

      if (updatedLeadData && auditData) {
        const updatedLead = mapLeadRow(updatedLeadData as LeadRow);
        const updateEntry = mapLeadUpdateRow(auditData as LeadUpdateRow);
        await Promise.all([
          indexLeadChunks(updatedLead, verified.ownerId),
          indexLeadUpdateChunk(leadId, verified.ownerId, updateEntry),
        ]);
        payload = { lead: updatedLead, update: updateEntry };
      } else {
        throw new Error("Failed to save lead update.");
      }
    } else if (toolName === "save_winning_angle") {
      const tag = normalizeObjectionTag(String(args.tag || ""));
      const winningAngle = String(args.winningAngle || "").trim();
      if (!tag || winningAngle.length < 10) {
        throw new Error("Provide a valid tag and winningAngle (10+ chars).");
      }
      const { data, error } = await supabase
        .from("objection_playbooks")
        .insert({
          owner_id: verified.ownerId,
          tag,
          winning_angle: winningAngle,
          source_lead_id: args.sourceLeadId ? String(args.sourceLeadId) : null,
        })
        .select("*")
        .single();
      if (error || !data) throw new Error(error?.message || "Save failed.");
      payload = mapPlaybookRow(data as ObjectionPlaybookRow);
    } else {
      await logMcpAudit({
        ownerId: verified.ownerId,
        tokenId: verified.tokenId,
        toolName,
        status: "error",
        detail: "Unknown tool",
      });
      return jsonRpcErr(id, -32601, `Unknown tool: ${toolName}`);
    }

    await logMcpAudit({
      ownerId: verified.ownerId,
      tokenId: verified.tokenId,
      toolName,
      status: "ok",
    });

    return jsonRpcOk(id, {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tool execution failed.";
    await logMcpAudit({
      ownerId: verified.ownerId,
      tokenId: verified.tokenId,
      toolName,
      status: "error",
      detail: message,
    });
    return jsonRpcOk(id, {
      isError: true,
      content: [{ type: "text", text: message }],
    });
  }
}
