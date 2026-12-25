# AGENTS.md

Shared context and working rules for AI coding agents collaborating on **Leadbook**.

## Project Snapshot
- **Purpose:** Real-estate lead triage desk — multi-channel intake (Quick Paste, Form, CSV import, Webhook) → deduplication → hybrid deterministic + Groq scoring (`0–100`, `Hot`/`Warm`/`Cold`) → Supabase persistence → Overview dashboard, scannable brief, Call Sprint clusters, Objection Playbook, on-demand RAG assistant, and scoped MCP server.
- **Stack:** Next.js 14 (App Router), React 18, TypeScript (strict), Tailwind CSS 3, Zod, `lucide-react`, Groq API (`openai/gpt-oss-120b` standard + `openai/gpt-oss-20b` fast via native `fetch`), Supabase (Auth + PostgreSQL via `@supabase/supabase-js`).
- **Source of truth docs:**
  - Product & setup: [`README.md`](README.md)
  - Visual & anti-slop UI rules: [`DESIGN.md`](DESIGN.md)
  - Contributor workflow: [`CONTRIBUTING.md`](CONTRIBUTING.md)
  - Database schema: [`supabase/schema.sql`](supabase/schema.sql)

## Architecture Map
- **Auth & middleware:**
  - `src/middleware.ts` — Guards browser pages (redirects to `/login`) and API routes (`401`); leaves `/login`, `/api/auth/*`, `/api/mcp`, and `/api/webhooks/*` open for their own auth.
  - `src/lib/auth.ts` — Zero-dependency Supabase Auth session cookie helper (`getSessionUser`, `requireApiUser`, cookie setters).
  - `src/app/api/auth/{login,signup,logout,me}/route.ts` — Email/password session endpoints.
  - `src/app/login/page.tsx` — Split-screen editorial landing and sign-in / create-account page.
- **Ingestion & lead APIs:**
  - `src/app/api/leads/route.ts` — `GET` ranked leads (`owner_id`-scoped), `POST` validate → `ingestLeadForOwner()`.
  - `src/app/api/leads/extract/route.ts` — `POST` raw WhatsApp/email/portal paste → Groq fast-model extraction.
  - `src/app/api/leads/import/route.ts` — `POST` bulk CSV import (up to 15 rows/batch) with deduplication report.
  - `src/app/api/webhooks/leads/route.ts` — `POST` Bearer-authenticated (`read_write`) inbound webhook with flexible field aliases.
  - `src/app/api/leads/seed/route.ts` — `POST` insert 8 enriched demo leads + sample audit entries + sample playbook angles when workspace is empty.
  - `src/app/api/leads/[id]/route.ts` — `GET` lead + ordered `lead_messages` + `lead_updates` audit trail, `DELETE` lead (cascade).
  - `src/app/api/leads/[id]/chat/route.ts` — `POST` RAG-grounded crisp follow-up chat (`tsvector` + tag retrieval + last 4 turns) returning `sources`.
  - `src/app/api/leads/[id]/updates/route.ts` — `POST` log raw call note → Groq re-evaluate → update `leads` + insert `lead_updates` + re-index RAG.
  - `src/app/api/leads/[id]/rewrite/route.ts` — `POST` rewrite `suggested_response` around a playbook winning angle / counter-frame (fast model).
  - `src/app/api/playbook/route.ts` — `GET` saved winning angles, `POST` save a winning angle under a normalized objection tag.
  - `src/app/api/clusters/brief/route.ts` — `POST` generate shared Call Sprint brief for 2+ active `Hot`/`Warm` leads (fast model).
- **MCP server & tokens:**
  - `src/app/api/mcp/route.ts` — JSON-RPC 2.0 MCP endpoint (`initialize`, `tools/list`, `tools/call`) with `read` vs `read_write` scopes, allowlisted tools only, and audit logging.
  - `src/app/api/mcp/tokens/route.ts` & `src/app/api/mcp/tokens/[id]/route.ts` — Create, list, and revoke SHA-256 hashed `lb_mcp_...` Bearer tokens.
- **Core libraries (`src/lib/`):**
  - `groq.ts` — OpenAI-compatible Groq client (`GROQ_API_KEY`, `GROQ_BASE_URL`, `GROQ_MODEL`, `GROQ_FAST_MODEL`), model tiering, untrusted data separation, structured telemetry logging.
  - `scoring.ts` — Deterministic rules (`timeline /35`, `budget /20`, `objections /15`) + fixed `OBJECTION_TAXONOMY`, combined with LLM `intentScore /30`.
  - `rag.ts` — PostgreSQL-native hybrid retrieval (`lead_chunks` `tsvector` + tag boosting + matching playbook wins), pre-filtered by `owner_id` + `lead_id`.
  - `ingest.ts` — Shared deduplicating ingestion pipeline matching email, normalized phone, or exact name + location (repeats re-score into `lead_updates`).
  - `csv.ts` — Zero-dependency RFC-4180 CSV parser, portal header alias mapper, `normalizePhone`, `normalizeEmail`.
  - `intelligence.ts` — Objection tag normalization, cross-lead frequency stats, default counter-frames, Call Sprint clustering.
  - `mcp-auth.ts` — SHA-256 token hashing, Bearer verification, `logMcpAudit()`.
  - `logger.ts` — Structured JSON logger with `LOG_LEVEL` filtering and PII/secret redaction.
  - `supabase.ts` — Lazy server-only Supabase singleton (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
  - `types.ts` — Shared Zod schemas, TS interfaces, `deriveClusterKey`, and DB row mappers (`phone`, `email`, `source` optional).
- **UI components (`src/components/`):**
  - `LeadDashboard.tsx` — Shell with `Overview | Queue | Call sprint | Playbook` tabs, URL deep-link sync (`?tab=`, `?lead=`, `?tier=`, `?assistant=1`, `?cluster=`, `?tag=`), mobile master → detail navigation, and on-demand assistant drawer.
  - `OverviewDashboard.tsx` — Pipeline KPIs, Priority & Subtext Health stacked bars, top call list, recurring objections bar chart, and Call Sprint batch previews.
  - `LeadBrief.tsx` — Circular SVG score ring, `Prev/Next` steppers, `Copy link`, Subtext Radar, 4-factor breakdown, micro-battlecard, `Mark worked`, call-note re-scoring form, audit trail, contact/source display.
  - `LeadCopilot.tsx` — On-demand drawer (closed by default, `Esc` to close), quick prompts, `Save angle`, retrieval source pills.
  - `LeadIntakeModal.tsx` — 3-tab intake: `Quick paste` | `Form` | `CSV import` (with sample CSV download and dedupe summary report).
  - `ClusterSprintView.tsx` & `PlaybookView.tsx` — Batch call-sprint and objection-playbook views with `Copy link` and deep-link highlight/scroll.
  - `McpSettingsModal.tsx` — Scoped MCP token creation/revocation and client JSON snippet.
  - `PriorityBadge.tsx` — `PriorityBadge`, SVG `ScoreBlock`, `ScoreMiniBar`, `SubtextBadge`.
  - `SafeMarkdown.tsx` — XSS-safe markdown subset (no `dangerouslySetInnerHTML`).
  - `ErrorBoundary.tsx` — Client React Error Boundary wrapping `LeadDashboard` in `src/app/page.tsx`.

## Non-Negotiable Rules
1. **Secrets stay server-side:** Never read `GROQ_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in client components. Never commit `.env.local`. Never place real keys in `.env.example`.
2. **Keep API routes dynamic & lazy:** Keep `export const dynamic = "force-dynamic"` on API routes and initialize Supabase/Groq inside handlers so `npm run build` works in CI without secrets.
3. **Validate all AI & user inputs with Zod:** Update `supabase/schema.sql`, `src/lib/types.ts`, `src/lib/scoring.ts`, `src/lib/groq.ts`, and `src/lib/seed-data.ts` together when changing lead/analysis fields.
4. **Follow `DESIGN.md` strictly:** Warm stone canvas (`#F6F5F1`), flat white surfaces (`#FFFFFF`), hairline borders (`#E2DFD7`), forest green accent (`#1B4D3E`), `IBM Plex Mono` for numeric scores/budgets/counts. No indigo/purple gradients, decorative sparkle icons, fake status dots, or heavy drop shadows.
5. **Log safely:** Use `src/lib/logger.ts` for structured events — never log API keys, Bearer tokens, emails, phones, or raw customer messages.
6. **Keep `owner_id` scoping airtight:** Every DB query, RAG lookup, and MCP tool must filter by authenticated `owner_id`, never a client-supplied ID.

## Verification Commands
Run before opening or merging a PR:
```bash
npx tsc --noEmit
npx eslint src --ext .ts,.tsx
npm run build
```
