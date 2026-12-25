# Leadbook — Real-Estate Lead Desk

**Leadbook** is a full-stack web application that helps real-estate sales teams triage high volumes of incoming leads in seconds. Paste a buyer inquiry or chat transcript, and Leadbook analyzes it with **Groq** (`openai/gpt-oss-120b` + `openai/gpt-oss-20b`), persists it in **Supabase (PostgreSQL)** scoped to each signed-in user, ranks it against the pipeline, and provides a crisp **RAG-grounded** follow-up assistant plus a scoped **MCP server** for external AI agents.

---

## Core Features

| Feature | Description |
|---|---|
| **Authentication & Workspace Isolation** | Email/password sign-in and account creation at `/login` via Supabase Auth (httpOnly session cookies + Next.js middleware). Every query is strictly scoped by `owner_id`. |
| **Lead Intake & Real-World Ingestion** | Supports **Quick Paste** (paste raw WhatsApp/email/portal text → Groq `20b` auto-extracts fields), **Structured Form** (with `phone`, `email`, `source`, tolerates blank budget/timeline), **Bulk CSV Import** (RFC-4180 parser, sample CSV download, up to 15 rows/batch), and **`POST /api/webhooks/leads`** (Bearer-authenticated inbound JSON for Zapier/Meta/portals). Automatically deduplicates repeat inquiries by email, phone, or exact name + location into `lead_updates`. |
| **Dynamic Score Re-ranking & Audit Trail** | Every lead shows a 4-factor score breakdown with 1-line reasons. Logging a call/update note re-evaluates the lead, refreshes its next action and reply, records a timestamped delta (`previous → new`), and re-ranks the queue automatically. |
| **Objection Playbook & Micro-Battlecard** | Tracks recurring normalized objection tags across leads, lets reps mark suggested responses or chat replies as winning angles, and provides one-click reply rewrites around those angles. |
| **Ghosting / Contradiction Radar** | Compares stated timeline, budget, and requirements against actual message phrasing and flags `ALIGNED`, `CAUTION`, or `MISMATCH` with *Stated*, *Observed*, and *Verdict*. |
| **Call Sprint Cluster View** | Groups active `Hot` and `Warm` leads by `Location • Property Type` and generates a shared Call Sprint context brief (pricing benchmarks, common objections, talking points) for batches of 2+ leads. |
| **Crisp RAG Follow-up Assistant** | Zero-external-key PostgreSQL `tsvector` + tag hybrid retriever (`lead_chunks`) fetches only the top 4 relevant chunks + matching Playbook wins per question. Outputs short bold-lead bullets or blockquote drafts rendered with XSS-safe markdown and source pills. |
| **Scoped MCP Server (Bring-Your-Own-Agent)** | JSON-RPC 2.0 endpoint at `/api/mcp` authenticated via SHA-256 hashed, revocable Bearer tokens (`read` or `read_write` scopes) with allowlisted tools and full audit logging in `mcp_audit_logs`. |

---

## Architecture

```mermaid
flowchart LR
  USER["Browser (/login & Workspace)"]
  AGENT["External AI Agent (MCP Client)"]
  MW["Next.js Middleware\n(Session Cookie Guard)"]
  API["Next.js App Router API\n(Leads · Playbook · Clusters · Auth)"]
  MCP["/api/mcp\n(JSON-RPC 2.0 · Scoped Bearer Token)"]
  SCORE["Hybrid Scoring\n(src/lib/scoring.ts)"]
  RAG["tsvector + Tag RAG\n(src/lib/rag.ts)"]
  GROQ["Groq API\n(120b Standard / 20b Fast)"]
  DB["Supabase PostgreSQL\n(leads, lead_chunks, updates, playbook, mcp_*)"]

  USER --> MW --> API
  AGENT --> MCP
  API --> SCORE
  API --> RAG
  API --> GROQ
  API --> DB
  MCP --> RAG
  MCP --> GROQ
  MCP --> DB
```

---

## Cost & Latency Optimization

- **Model tiering:** Deep lead analysis, re-evaluation, and strategy chat use `GROQ_MODEL` (`openai/gpt-oss-120b`). Fast rewrites, tone tweaks, and Call Sprint briefs route to `GROQ_FAST_MODEL` (`openai/gpt-oss-20b`).
- **Hybrid RAG (zero embedding API key):** `lead_chunks` uses Postgres `tsvector` + tag boosting (~5–20 ms inside Supabase, zero extra HTTP round trip). Designed behind `src/lib/rag.ts` so `pgvector` embeddings can be swapped in later if large PDF/brochure corpora are added.
- **Tight context & output budgets:** Chat retrieves only top 4 chunks + last 4 messages verbatim with `max_tokens: 380`.
- **Deterministic scoring:** 70 of 100 points (`timeline`, `budget`, `objections`) are computed in TypeScript (`0` tokens, zero drift).

---

## Security & Prompt-Injection Hardening

- **Server-only secrets:** `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` never leave API routes.
- **Strict `owner_id` scoping:** Every DB query and RAG lookup filters by the authenticated `owner_id` (session cookie or hashed MCP token) — never a client-supplied ID.
- **Prompt-injection defenses:** Untrusted customer messages and call notes are wrapped in `<untrusted_customer_data>` delimiters; deterministic scoring caps/computes timeline & budget points so injected text cannot inflate scores; built-in chat has **zero tool execution**; responses render via XSS-safe [`SafeMarkdown.tsx`](src/components/SafeMarkdown.tsx) (no `dangerouslySetInnerHTML`).
- **Least-privilege MCP:** Tokens are stored SHA-256 hashed (`mcp_tokens`), shown once on creation, revocable anytime, scoped (`read` vs `read_write`), limited to allowlisted tools (no delete, no SQL, no arbitrary fetch), and logged in `mcp_audit_logs`.

---

## Prioritization Rubric (0–100)

| Factor | Weight | How It's Computed |
|---|---|---|
| **Timeline urgency** | `0–35 pts` | Deterministic rules (`src/lib/scoring.ts`), capped on `MISMATCH` subtext |
| **Intent & readiness** | `0–30 pts` | Groq judgment (`temperature: 0`) |
| **Budget clarity** | `0–20 pts` | Deterministic rules (penalized on `budget-gap` tag) |
| **Objection risk** | `0–15 pts` | Deterministic penalty from fixed taxonomy tags |

- **Hot:** `75–100` · **Warm:** `45–74` · **Cold:** `0–44`

---

## Database Schema

Defined in [`supabase/schema.sql`](supabase/schema.sql) (safe to re-run on existing projects):

- `public.leads` — Intake fields, AI brief, `score_breakdown`, `subtext_signal`, `objection_tags`, `cluster_key`, `owner_id`.
- `public.lead_messages` — Per-lead follow-up chat history.
- `public.lead_updates` — Score re-ranking audit trail (`previous_score`, `new_score`, `delta`, `reason`, `note`).
- `public.objection_playbooks` — Saved winning angles per normalized objection tag.
- `public.lead_chunks` — Generated `tsvector` + tag index for scoped RAG retrieval.
- `public.mcp_tokens` & `public.mcp_audit_logs` — Hashed MCP tokens and per-call audit trail.

---

## API Endpoints

| Method & Route | Purpose |
|---|---|
| `POST /api/auth/login` · `signup` · `logout` · `GET /api/auth/me` | Supabase Auth email/password session management (httpOnly cookies). |
| `GET / POST /api/leads` | List ranked leads or create + hybrid-analyze + RAG-index a new lead. |
| `GET / DELETE /api/leads/:id` | Fetch lead + messages + audit trail, or delete lead. |
| `POST /api/leads/:id/chat` | RAG-grounded crisp follow-up chat with source pills. |
| `POST /api/leads/:id/updates` | Log call note → re-evaluate → update lead + append audit entry + re-index RAG. |
| `POST /api/leads/:id/rewrite` | Rewrite suggested reply around a playbook angle (uses fast model). |
| `GET / POST /api/playbook` | List and save winning angles under normalized objection tags. |
| `POST /api/clusters/brief` | Generate shared Call Sprint context brief for 2+ active leads (uses fast model). |
| `POST /api/leads/extract` | Auto-extracts structured lead fields from messy raw WhatsApp/email/portal text (fast model). |
| `POST /api/leads/import` | Bulk-imports portal CSV exports (up to 15 rows/batch) with automatic deduplication and per-row report. |
| `POST /api/webhooks/leads` | Inbound webhook for Zapier, Meta Lead Ads, portals, or WhatsApp API (requires `read_write` Bearer token). |
| `POST /api/leads/seed` | Load 8 enriched sample leads, audit entries, and playbook wins into an empty workspace. |
| `POST /api/mcp` | JSON-RPC 2.0 MCP server (`initialize`, `tools/list`, `tools/call`). |
| `GET / POST /api/mcp/tokens` · `DELETE /api/mcp/tokens/:id` | Create, list, and revoke scoped MCP Bearer tokens. |

---

## MCP Tools

Connect external agents via **MCP** button in the top bar (paste the generated JSON config with your Bearer token):

- **Read tools (`read` or `read_write`):** `list_leads`, `get_lead_brief`, `search_lead_context`, `get_objection_playbook`, `get_call_sprint_clusters`
- **Write tools (`read_write` only):** `log_lead_update`, `save_winning_angle`

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Database setup:** Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase **SQL Editor**.
3. **Configure `.env.local`** (copy from [`.env.example`](.env.example), never commit `.env.local`):
   ```env
   GROQ_API_KEY=gsk_your-groq-api-key
   GROQ_BASE_URL=https://api.groq.com/openai/v1
   GROQ_MODEL=openai/gpt-oss-120b
   GROQ_FAST_MODEL=openai/gpt-oss-20b

   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-secret-or-service-role-key
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
4. **Run locally:**
   ```bash
   npm run dev
   ```
   Visit [http://localhost:3000](http://localhost:3000) → create an account at `/login` → click **Load 8 sample leads**.

---

## Key Technical Decisions

- **Hybrid deterministic + LLM scoring (`src/lib/scoring.ts`):** Keeping 70/100 points in TypeScript (`timeline`, `budget`, `objections`) prevents score drift across retries and stops prompt-injected customer messages from inflating priority.
- **Zero-key `tsvector` + tag RAG (`src/lib/rag.ts`):** Runs inside Supabase in ~5–20 ms with zero extra API key or HTTP round trip. Abstracted behind a clean retriever interface so `pgvector` embeddings can be swapped in when large PDF/brochure corpora are added.
- **Model tiering (`src/lib/groq.ts`):** Routes extraction, rewrites, and Call Sprint briefs to `openai/gpt-oss-20b`, reserving `openai/gpt-oss-120b` for deep analysis, re-evaluation, and strategy chat.
- **Shared ingestion pipeline (`src/lib/ingest.ts`):** Form, Quick Paste, CSV import, and Webhook all pass through one deduplicating pipeline so repeat inquiries update existing leads instead of creating duplicates.

---

## Known Limitations & Production Roadmap

- **Synchronous CSV batches:** Bulk CSV imports process sequentially (capped at 15 rows/batch) to respect Groq free-tier rate limits. At production scale, move ingestion behind a background job queue with retry/backoff.
- **Keyword/tag RAG vs. semantic vectors:** `tsvector` + normalized tags handle exact terms and common synonyms well, but pure paraphrases without matching tags would benefit from `pgvector` embeddings.
- **No external read-only share links:** URL deep-links (`/?tab=queue&lead=<id>`, `?tab=sprint&cluster=...`, `?tab=playbook&tag=...`) require signing into the owning workspace. External broker sharing would add revocable `/share/<token>` links.
- **Single-user workspace ownership:** Auth isolates each user by `owner_id`, without team/role hierarchies (`manager` vs `rep`) yet.

---

## Tech Stack & Design

- **Stack:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS 3, Zod, `lucide-react`, Groq API, Supabase (Auth + PostgreSQL).
- **Design system:** Documented in [`DESIGN.md`](DESIGN.md) (warm-stone `#F6F5F1` canvas, `#FFFFFF` flat surfaces, `#E2DFD7` hairline borders, `#1B4D3E` forest-green accent, `IBM Plex Mono` tabular numerals).
- **AI agent & contributor docs:** See [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md), and [`CONTRIBUTING.md`](CONTRIBUTING.md).
