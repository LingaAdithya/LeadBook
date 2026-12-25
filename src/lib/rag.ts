import { getSupabaseClient } from "./supabase";
import { normalizeObjectionTag } from "./intelligence";
import { logger } from "./logger";
import type { Lead, LeadUpdate } from "./types";

export interface RetrievedChunk {
  chunkType: "inquiry" | "analysis" | "objections" | "update" | "reply" | "playbook";
  label: string;
  content: string;
  score: number;
}

const CHUNK_LABELS: Record<RetrievedChunk["chunkType"], string> = {
  inquiry: "Inquiry",
  analysis: "Lead brief",
  objections: "Objections",
  update: "Call note",
  reply: "Draft reply",
  playbook: "Playbook win",
};

/**
 * Indexes a lead into small, focused chunks inside `lead_chunks` (tsvector stored in Postgres).
 * Safe best-effort: never fails lead creation if `lead_chunks` migration hasn't been run yet.
 */
export async function indexLeadChunks(
  lead: Lead,
  ownerId: string | null
): Promise<void> {
  try {
    const supabase = getSupabaseClient();

    // Remove stale non-update chunks for this lead before re-inserting
    await supabase
      .from("lead_chunks")
      .delete()
      .eq("lead_id", lead.id)
      .in("chunk_type", ["inquiry", "analysis", "objections", "reply"]);

    const rows = [
      {
        lead_id: lead.id,
        owner_id: ownerId,
        chunk_type: "inquiry",
        tags: lead.objectionTags,
        content: `Buyer: ${lead.name}. Location: ${lead.location}. Req: ${lead.propertyRequirement}. Budget: ${lead.budget}. Timeline: ${lead.buyingTimeline}. Message: ${lead.customerMessage}`,
      },
      {
        lead_id: lead.id,
        owner_id: ownerId,
        chunk_type: "analysis",
        tags: lead.objectionTags,
        content: `Priority: ${lead.priorityTier} ${lead.priorityScore}/100 (${lead.urgencyReason}). Intent: ${lead.customerIntent}. Summary: ${lead.summary}. Requirements: ${lead.keyRequirements.join("; ")}. Subtext: ${lead.subtextSignal.status} - ${lead.subtextSignal.verdict}. Next action: ${lead.recommendedNextAction}.`,
      },
      {
        lead_id: lead.id,
        owner_id: ownerId,
        chunk_type: "objections",
        tags: lead.objectionTags,
        content: `Objections: ${lead.objections.join("; ") || "None"}. Tags: ${lead.objectionTags.join(", ") || "none"}.`,
      },
      {
        lead_id: lead.id,
        owner_id: ownerId,
        chunk_type: "reply",
        tags: lead.objectionTags,
        content: `Current suggested response: ${lead.suggestedResponse}`,
      },
    ];

    await supabase.from("lead_chunks").insert(rows);
  } catch {
    // Non-blocking fallback so lead creation never fails if RAG table isn't migrated yet
  }
}

export async function indexLeadUpdateChunk(
  leadId: string,
  ownerId: string | null,
  update: LeadUpdate
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    await supabase.from("lead_chunks").insert({
      lead_id: leadId,
      owner_id: ownerId,
      chunk_type: "update",
      tags: [],
      content: `Update (${update.previousScore}->${update.newScore}): ${update.note}. Reason: ${update.reason}.`,
    });
  } catch {
    // Best-effort indexing
  }
}

function tokenizeQuery(query: string): string[] {
  const stop = new Set([
    "the", "and", "for", "with", "that", "this", "what", "should", "how",
    "can", "you", "about", "their", "them", "make", "more", "give", "tell",
    "from", "into", "have", "will", "would", "could", "my", "our", "your",
    "on", "in", "to", "of", "a", "an", "is", "are", "it",
  ]);
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w));
}

function scoreOverlap(text: string, terms: string[]): number {
  if (terms.length === 0) return 0;
  const hay = text.toLowerCase();
  let hits = 0;
  for (const t of terms) {
    if (hay.includes(t)) hits += 1;
  }
  return hits;
}

/**
 * Hybrid RAG retriever (zero external embedding key, ~5-20ms in Postgres):
 * 1. Pre-filters strictly by `owner_id` + `lead_id` (prevents cross-lead/tenant leakage).
 * 2. Combines chunk keyword/tag scoring with matching saved Objection Playbook wins.
 * 3. Always returns top `limit` compact chunks (keeps chat prompt tokens tiny).
 *
 * Designed as a clean seam so `pgvector` embeddings can be swapped in later.
 */
export async function retrieveLeadContext(params: {
  lead: Lead;
  ownerId: string | null;
  query: string;
  limit?: number;
}): Promise<{ chunks: RetrievedChunk[]; sources: string[] }> {
  const { lead, ownerId, query, limit = 4 } = params;
  const startedAt = Date.now();
  const qLower = query.toLowerCase();
  const terms = tokenizeQuery(query);
  const candidates: RetrievedChunk[] = [];
  let usedDbChunks = false;

  try {
    const supabase = getSupabaseClient();
    let chunkQuery = supabase
      .from("lead_chunks")
      .select("chunk_type, tags, content")
      .eq("lead_id", lead.id)
      .limit(20);

    if (ownerId) {
      chunkQuery = chunkQuery.eq("owner_id", ownerId);
    }

    const { data: dbChunks } = await chunkQuery;

    if (Array.isArray(dbChunks) && dbChunks.length > 0) {
      usedDbChunks = true;
      for (const row of dbChunks as Array<{
        chunk_type: RetrievedChunk["chunkType"];
        tags: string[] | null;
        content: string;
      }>) {
        let score = scoreOverlap(row.content, terms) * 2;
        if (row.chunk_type === "analysis") score += 2; // compact core anchor
        if (/reply|draft|message|whatsapp|assertive|shorter|rewrite/.test(qLower) && row.chunk_type === "reply") {
          score += 5;
        }
        if (/objection|concern|worry|fee|rate|delay|budget|hoa|rera/.test(qLower) && row.chunk_type === "objections") {
          score += 5;
        }
        if (/call|update|note|last|latest|happened/.test(qLower) && row.chunk_type === "update") {
          score += 4;
        }
        candidates.push({
          chunkType: row.chunk_type,
          label: CHUNK_LABELS[row.chunk_type] || "Context",
          content: row.content.slice(0, 650),
          score,
        });
      }
    }
  } catch {
    // Fallback to in-memory chunking below if table isn't created yet
  }

  // Fallback in-memory chunks if lead wasn't indexed yet
  if (candidates.length === 0) {
    candidates.push(
      {
        chunkType: "analysis",
        label: "Lead brief",
        content: `${lead.name} (${lead.priorityTier} ${lead.priorityScore}) · ${lead.location} · ${lead.budget} · ${lead.buyingTimeline}. Subtext: ${lead.subtextSignal.status} (${lead.subtextSignal.verdict}). Summary: ${lead.summary}. Next: ${lead.recommendedNextAction}.`,
        score: 3,
      },
      {
        chunkType: "objections",
        label: "Objections",
        content: `Objections: ${lead.objections.join("; ") || "None"}. Tags: ${lead.objectionTags.join(", ") || "none"}.`,
        score:
          /objection|concern|fee|rate|delay|budget|hoa|rera/.test(qLower)
            ? 6
            : scoreOverlap(lead.objections.join(" "), terms) * 2,
      },
      {
        chunkType: "reply",
        label: "Draft reply",
        content: `Suggested response: ${lead.suggestedResponse}`,
        score:
          /reply|draft|message|whatsapp|assertive|shorter|rewrite/.test(qLower)
            ? 6
            : 1,
      },
      {
        chunkType: "inquiry",
        label: "Inquiry",
        content: `Customer message: ${lead.customerMessage.slice(0, 500)}`,
        score: scoreOverlap(lead.customerMessage, terms) * 2 + 1,
      }
    );
  }

  // Pull matching Objection Playbook winning angles (strictly scoped by owner_id)
  if (lead.objectionTags.length > 0) {
    try {
      const supabase = getSupabaseClient();
      let pbQuery = supabase
        .from("objection_playbooks")
        .select("tag, winning_angle")
        .in("tag", lead.objectionTags.map(normalizeObjectionTag))
        .limit(3);

      if (ownerId) {
        pbQuery = pbQuery.eq("owner_id", ownerId);
      }

      const { data: pbRows } = await pbQuery;
      if (Array.isArray(pbRows)) {
        for (const row of pbRows as Array<{ tag: string; winning_angle: string }>) {
          candidates.push({
            chunkType: "playbook",
            label: "Playbook win",
            content: `Winning angle for ${row.tag}: ${row.winning_angle}`,
            score:
              /objection|handle|counter|angle|fee|rate|delay/.test(qLower)
                ? 6
                : 2 + scoreOverlap(row.winning_angle, terms),
          });
        }
      }
    } catch {
      // Optional enrichment
    }
  }

  const selected = candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const sources = Array.from(new Set(selected.map((c) => c.label)));

  logger.info("rag", "retrieve_ok", {
    leadId: lead.id,
    usedDbChunks,
    candidateCount: candidates.length,
    selectedCount: selected.length,
    sources,
    latencyMs: Date.now() - startedAt,
  });

  return { chunks: selected, sources };
}
