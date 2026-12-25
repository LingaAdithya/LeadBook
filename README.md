# Leadbook — Real-Estate Lead Desk

**Leadbook** is an AI-powered real-estate lead triage platform that turns noisy inbound inquiries into ranked action briefs, recurring objection playbooks, and focused call sprints. It combines **Groq** multi-tier inference, **PostgreSQL-native hybrid retrieval**, **deterministic + LLM hybrid scoring**, and a scoped **MCP server** on top of **Supabase**.

- **Live Demo:** `https://lead-book-weld.vercel.app`

---

## Product Preview

> Add screenshots here once captured from your deployed app:
> - **Overview Dashboard** — KPIs, priority distribution, subtext health, recurring objections
> - **Lead Brief** — circular score breakdown, subtext radar, objection battlecard, audit trail
> - **On-Demand RAG Assistant** — concise bulleted call prep and draft replies with source labels
> - **MCP Settings** — scoped token generation and client configuration

---

## Core Features

| Category | Capability |
|---|---|
| **Dashboard & Pipeline Intelligence** | At-a-glance KPI cards, priority distribution, subtext radar health, top-ranked call queue, recurring objections chart, and deep-linked views. |
| **Multi-channel Lead Ingestion** | Supports **Quick Paste** auto-extraction, a structured form (with optional contact/source fields), bulk CSV imports with per-row reporting, and an authenticated inbound webhook — all routed through a shared deduplication pipeline that logs repeat inquiries as updates. |
| **Dynamic Scoring & Audit Trail** | Four-factor explainable score (`0–100`) mapped to `Hot / Warm / Cold`. Logging call notes re-evaluates the lead, refreshes the next action and draft reply, appends a timestamped score delta, and re-ranks the queue. |
| **Objection Intelligence & Contradiction Detection** | Extracts normalized objection tags across leads, tracks frequency, surfaces counter-frames and saved winning angles with one-click reply rewrites, and flags `ALIGNED`, `CAUTION`, or `MISMATCH` subtext signals between stated details and buyer phrasing. |
| **Call Sprint Clustering** | Groups active `Hot` and `Warm` leads by `Location • Property Type` and generates a shared segment brief (pricing benchmarks, common objections, talking points) for batches of 2+ leads. |
| **RAG Assistant** | On-demand follow-up assistant grounded in the active lead and matching objection playbook wins, returning concise bullets or copy-ready drafts with retrieval source indicators. |
| **Scoped MCP Integration** | JSON-RPC 2.0 MCP endpoint allowing external AI agents to query prioritized leads, search lead context, read playbooks/clusters, and (when permitted) log updates or save winning angles. |
| **Authentication & Security** | Email/password authentication with protected routes and APIs, user-scoped data access, server-side secrets, and revocable scoped agent tokens. |

---

## System Architecture

```mermaid
flowchart LR
  USER["Salesperson (Browser)"]
  AGENT["External AI Agent (MCP Client)"]
  APP["Next.js App Router\n(Auth Guard · API Routes)"]
  MCP["/api/mcp\n(JSON-RPC 2.0)"]
  PIPE["Shared Ingestion &\nHybrid Scoring"]
  RAG["PostgreSQL-Native\nHybrid Retrieval"]
  GROQ["Groq API\n(120B Standard / 20B Fast)"]
  DB["Supabase\n(Auth + PostgreSQL)"]

  USER --> APP
  AGENT --> MCP
  APP --> PIPE
  APP --> RAG
  APP --> GROQ
  APP --> DB
  MCP --> RAG
  MCP --> GROQ
  MCP --> DB
```

All ingestion channels share a single deduplicating pipeline before analysis and indexing. API routes and MCP tool calls execute exclusively on the server, keeping provider credentials out of the browser.

---

## AI Engineering

### Hybrid Scoring & Prioritization Rubric (`0–100`)
To avoid pure-LLM score drift and reduce token cost, Leadbook splits scoring between deterministic rules and focused model judgment:

| Factor | Weight | Computation |
|---|---|---|
| **Timeline urgency** | `0–35 pts` | Deterministic rules (capped on `MISMATCH` subtext) |
| **Intent & readiness** | `0–30 pts` | Groq model judgment (`temperature: 0`) |
| **Budget clarity** | `0–20 pts` | Deterministic rules (penalized on `budget-gap`) |
| **Objection risk** | `0–15 pts` | Deterministic penalty from fixed objection taxonomy |

Tiers: **Hot** (`75–100`) · **Warm** (`45–74`) · **Cold** (`0–44`)

### Model Tiering (Cost Optimization)
- **Standard model (`openai/gpt-oss-120b`):** Deep lead analysis, update re-evaluation, and strategy questions.
- **Fast model (`openai/gpt-oss-20b`):** Quick-paste field extraction, reply rewrites, tone adjustments, and Call Sprint briefs.

### PostgreSQL-Native Hybrid RAG
Leadbook uses PostgreSQL-native hybrid retrieval combining full-text search (`tsvector`) and normalized objection-tag matching, eliminating the need for an external embedding service. Retrieval is scoped to the authenticated user and active lead, returning only the top relevant chunks plus matching playbook wins alongside a compact recent-turn window.

### Prompt-Injection Mitigation
- Untrusted buyer messages and call notes are separated from system instructions before model calls.
- Deterministic scoring constrains timeline, budget, and objection weights in code so injected text cannot override priority math.
- The built-in follow-up assistant is text-only (no tool execution or database write capabilities) and renders output through an XSS-safe markdown subset.

### MCP Integration
External agents connect over `/api/mcp` with scoped, revocable Bearer tokens:
- **Read tools:** `list_leads`, `get_lead_brief`, `search_lead_context`, `get_objection_playbook`, `get_call_sprint_clusters`
- **Write tools (`read_write` scope only):** `log_lead_update`, `save_winning_angle`

### Key API Capabilities
- **Lead ingestion & analysis:** Structured intake, Quick Paste field extraction, bulk CSV import, and authenticated webhook ingestion.
- **Updates & re-ranking:** Call-note re-evaluation, audit-trail logging, and angle-based reply rewrites.
- **RAG assistant:** Context-scoped follow-up chat returning source labels.
- **MCP & token management:** JSON-RPC 2.0 tool interface plus per-user token creation and revocation.

*(See developer documentation in `AGENTS.md` and `CONTRIBUTING.md` for detailed route contracts and architecture conventions.)*

---

## Security & Data Isolation

- **Authentication:** Protected browser routes and API endpoints managed via Supabase Auth sessions.
- **Ownership scoping:** Database queries and retrieval lookups are scoped to the authenticated user's `owner_id`.
- **Token permissions:** MCP and webhook tokens are stored hashed, shown once at creation, revocable, scoped (`read` vs `read_write`), and recorded in an audit log.
- **Server-only credentials:** Model and database service keys never reach the client bundle.

---

## Tech Stack & Database

- **Frontend / Backend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS 3, Zod, `lucide-react`
- **AI Inference:** Groq API (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`)
- **Database & Auth:** Supabase (PostgreSQL + Auth)

### Database Schema Overview (`supabase/schema.sql`)
- `leads` — Lead intake, contact/source fields, AI analysis, priority score, subtext signal, tags, and cluster key.
- `lead_messages` — Per-lead follow-up assistant conversation history.
- `lead_updates` — Timestamped score re-ranking audit trail.
- `objection_playbooks` — Saved winning angles grouped by normalized objection tag.
- `lead_chunks` — PostgreSQL full-text (`tsvector`) and tag index for scoped RAG retrieval.
- `mcp_tokens` & `mcp_audit_logs` — Hashed agent tokens and tool-call audit records.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Initialize database:** Run `supabase/schema.sql` in your Supabase SQL Editor.
3. **Configure environment variables:** Copy `.env.example` to `.env.local` and fill in your credentials:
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
   Open [http://localhost:3000](http://localhost:3000), create an account at `/login`, and click **Load 8 sample leads**.

---

## Known Limitations & Roadmap

- **Synchronous CSV imports:** Batches are capped and processed sequentially to stay within free-tier rate limits; production scale would use a background queue with retry/backoff.
- **Keyword + tag retrieval vs. semantic vectors:** Full-text + tag matching works well for domain terms, but pure paraphrases without matching tags would benefit from `pgvector` embeddings.
- **No external read-only share links:** Deep links require signing into the owning workspace.
- **Single-user workspace ownership:** Data is isolated per user without team/role hierarchies (`manager` vs `rep`) yet.

---

## AI Usage Disclosure

- **Antigravity (AI coding assistant):** Used as a development assistant for code generation, scaffolding, debugging suggestions, refactoring assistance, and UI iteration. It supported implementation across the Next.js application, Groq integrations, Supabase Auth, PostgreSQL-based RAG, MCP server, ingestion pipelines, and documentation. AI-generated suggestions and code were treated as implementation inputs, not authoritative solutions.

- **Engineering & Architecture (Author):** Product conception, requirements definition, system architecture, feature design, technology selection, data modelling, and engineering trade-offs were driven by the author. This included designing the hybrid deterministic + LLM scoring system, defining the multi-tier model routing strategy, structuring the shared lead ingestion pipeline, implementing user-scoped data access, designing the PostgreSQL retrieval approach, and establishing the MCP authentication, permissions, and tool boundaries. The author directed implementation, integrated components across the application, evaluated generated code, resolved integration issues, and refined the system through iterative testing.

- **Design Reference:** UI principles and visual inspiration were drawn from `unslop-ui`, `unslop-anything`, and `avoid-ai-design`. The resulting interface, component composition, interaction patterns, and application-specific design decisions were adapted and refined for Leadbook.

- **Verification & Responsibility:** The author reviewed the final implementation, validated application workflows, and took responsibility for the delivered functionality and technical decisions. TypeScript checks, ESLint, production builds, API integrations, authentication flows, data isolation, AI workflows, and live application behaviour were tested and reviewed before delivery.
