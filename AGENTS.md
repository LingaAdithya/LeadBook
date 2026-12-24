# AGENTS.md

Shared context and working rules for AI coding agents collaborating on **Leadbook**.

## Project Snapshot
- **Purpose:** Real-estate lead triage desk — intake inquiry → Groq structured analysis & priority scoring (`0–100`, `Hot`/`Warm`/`Cold`) → Supabase persistence → scannable 3-panel UI + grounded per-lead follow-up chat.
- **Stack:** Next.js 14 (App Router), React 18, TypeScript (strict), Tailwind CSS 3, Zod, `lucide-react`, Groq API (`openai/gpt-oss-120b` via native `fetch`), Supabase PostgreSQL (`@supabase/supabase-js`).
- **Source of truth docs:**
  - Product & setup: [`README.md`](README.md)
  - Visual & anti-slop UI rules: [`DESIGN.md`](DESIGN.md)
  - Database schema: [`supabase/schema.sql`](supabase/schema.sql)

## Architecture Map
- `src/app/api/leads/route.ts` — `GET` ranked leads (`priority_score desc`), `POST` validate → Groq JSON analysis (with breakdown, subtext signal, objection tags, cluster key) → insert to Supabase.
- `src/app/api/leads/[id]/route.ts` — `GET` lead + ordered `lead_messages` + `lead_updates` audit trail, `DELETE` lead (cascade deletes messages & updates).
- `src/app/api/leads/[id]/chat/route.ts` — `POST` persist user message → Groq grounded reply using full lead context + last 12 messages → persist assistant reply.
- `src/app/api/leads/[id]/updates/route.ts` — `POST` log raw call note → Groq re-evaluate score/breakdown/subtext/action/reply → update `leads` + insert `lead_updates` audit entry.
- `src/app/api/leads/[id]/rewrite/route.ts` — `POST` rewrite `suggested_response` using a playbook winning angle / counter-frame.
- `src/app/api/playbook/route.ts` — `GET` saved winning angles, `POST` save a winning angle under a normalized objection tag.
- `src/app/api/clusters/brief/route.ts` — `POST` generate shared Call Sprint context brief for 2+ active `Hot`/`Warm` leads.
- `src/app/api/leads/seed/route.ts` — `POST` insert 8 enriched demo leads + sample audit entries + sample playbook angles **only** when `leads` table is empty.
- `src/lib/groq.ts` — OpenAI-compatible Groq client (`GROQ_API_KEY`, `GROQ_BASE_URL`, `GROQ_MODEL`), 4-factor scoring rubric, subtext radar, re-evaluation, angle rewrite, cluster brief, and grounded chat prompts.
- `src/lib/intelligence.ts` — Pure helpers for objection tag normalization, cross-lead frequency aggregation, default counter-frames, and Call Sprint clustering.
- `src/lib/supabase.ts` — Lazy server-only Supabase singleton (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
- `src/lib/types.ts` — Shared Zod schemas, TS interfaces, `deriveClusterKey`, and DB row mappers.
- `src/components/` — Client UI: `LeadDashboard`, `LeadBrief`, `LeadCopilot`, `LeadIntakeModal`, `ClusterSprintView`, `PlaybookView`, `PriorityBadge`.

## Non-Negotiable Rules
1. **Secrets stay server-side:** Never read `GROQ_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in client components. Never commit `.env.local`. Never place real keys in `.env.example`.
2. **Keep API routes dynamic & lazy:** Keep `export const dynamic = "force-dynamic"` on API routes and initialize Supabase/Groq inside handlers so `npm run build` works in CI without secrets.
3. **Validate all AI & user inputs with Zod:** Update `src/lib/types.ts`, `src/lib/groq.ts`, `supabase/schema.sql`, and `src/lib/seed-data.ts` together whenever changing the lead or analysis shape.
4. **Follow `DESIGN.md` strictly:** Warm stone canvas (`#F6F5F1`), flat white surfaces (`#FFFFFF`), hairline borders (`#E2DFD7`), forest green accent (`#1B4D3E`), `IBM Plex Mono` for numeric scores/budgets/counts. No indigo/purple gradients, decorative sparkle icons, fake status dots, uppercase tracked eyebrows, or nested shadow cards.
5. **Stay grounded in prompts:** Do not modify `src/lib/groq.ts` in ways that let the model invent street addresses, prices, or facts missing from the lead context.

## Verification Commands
Run before opening or merging a PR:
```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Known Scope / Security Architecture
- **Auth & multi-user isolation:** Protected by Supabase Auth session cookies (`src/lib/auth.ts`, `src/middleware.ts`, `/login`). Every API route calls `requireApiUser()` and scopes queries by `owner_id`.
- **Hybrid scoring:** `src/lib/scoring.ts` computes timeline (`/35`), budget (`/20`), and objection risk (`/15`) deterministically so prompt injection cannot inflate scores. LLM estimates `intentScore` (`/30`) + subtext + taxonomy-clamped tags.
- **RAG (`src/lib/rag.ts`):** Zero-external-key PostgreSQL `tsvector` + tag hybrid retriever (`lead_chunks`), pre-filtered by `owner_id` + `lead_id`. Ready to swap in `pgvector` embeddings later.
- **MCP (`src/app/api/mcp/route.ts`):** JSON-RPC 2.0 endpoint authenticated via SHA-256 hashed per-user Bearer tokens (`mcp_tokens`), explicit `read` vs `read_write` scopes, allowlisted tools only, and full audit log (`mcp_audit_logs`).
- **Prompt-injection hardening:** Untrusted buyer text & call notes wrapped in `<untrusted_customer_data>`, text-only built-in chat (zero tools), XSS-safe markdown renderer (`SafeMarkdown.tsx`).
