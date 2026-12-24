# Leadbook — Real-Estate Lead Desk

**Leadbook** is a full-stack web application that helps real-estate sales teams triage high volumes of incoming leads in seconds. Paste a buyer inquiry or chat transcript, and Leadbook analyzes it with **Groq** (`openai/gpt-oss-120b`), persists it in **Supabase (PostgreSQL)**, ranks it against every other lead in your pipeline, and gives the salesperson a grounded per-lead follow-up assistant.

---

## The Problem It Solves

Real-estate teams receive dozens to hundreds of inquiries a day from portals, WhatsApp, email, and calls. Reading every thread manually wastes time on low-intent browsers while pre-approved, ready-to-buy leads cool off.

Leadbook answers three questions in under 5 seconds:
1. **Which leads matter right now?** — Ranked priority score (`0–100`) and tier (`Hot` / `Warm` / `Cold`) with a one-line urgency reason.
2. **What does the buyer actually want (and worry about)?** — Structured summary, intent, must-have requirements, and objections/concerns.
3. **What should the salesperson do next?** — Concrete next action, a copy-ready reply, and a grounded follow-up assistant for call prep or message rewrites.

---

## Core Features

| Feature | Description |
|---|---|
| **Lead Intake Form** | Captures Name, Location, Property requirement, Budget, Buying timeline, and free-text Customer message / transcript. Includes a *Fill sample* button for fast testing. |
| **Structured AI Analysis (Groq)** | Calls Groq's OpenAI-compatible Chat Completions API in JSON mode and validates the output with Zod before saving. Generates summary, customer intent, key requirements, objections, normalized objection tags, recommended next action, suggested response, priority score, score breakdown, subtext signal, cluster key, and urgency reason. |
| **Dynamic Score Re-ranking & Audit Trail** | Breaks every score into 4 weighted factors (timeline `/35`, intent `/30`, budget `/20`, objection risk `/15`) with 1-line reasons. Logging a call/update note re-evaluates the lead with Groq, refreshes its next action and reply, records a timestamped delta (`previous → new`), and automatically re-ranks the queue. |
| **Objection Playbook & Micro-Battlecard** | Extracts normalized objection tags across all leads, tracks frequency, lets reps mark any suggested response or chat reply as a winning angle, and provides one-click reply rewrites around that angle in both the lead brief and the **Playbook** view. |
| **Ghosting / Contradiction Radar** | Compares stated timeline/budget/requirements against actual message phrasing and flags `ALIGNED`, `CAUTION`, or `MISMATCH` with *Stated*, *Observed*, and a crisp *Verdict*. |
| **Call Sprint Cluster View** | Groups active `Hot` and `Warm` leads by `Location • Property Type` and generates a shared Call Sprint context brief (pricing benchmarks, common objections, talking points) for any batch with 2+ leads. |
| **Prioritized Lead Queue (Supabase)** | Stores all leads in PostgreSQL, ranks them automatically by `priority_score` descending, and supports instant search plus `All / Hot / Warm / Cold` tier filtering. Includes a one-click **Load 8 sample leads** button when empty. |
| **Grounded Follow-up Assistant** | Per-lead chat persisted in Supabase (`lead_messages`) and grounded in that lead's context, subtext signal, objections, and recent history. |
| **Scannable, Restrained UI** | 3-panel master-detail workspace built for speed with **Queue**, **Call sprint**, and **Playbook** views. See [`DESIGN.md`](DESIGN.md) for the full design system. |

---

## Architecture

```mermaid
flowchart LR
  UI["Next.js Client Workspace\n(LeadDashboard · LeadBrief · LeadCopilot)"]
  API["Next.js App Router API\n(/api/leads, /api/leads/[id], /chat, /seed)"]
  GROQ["Groq API\n(openai/gpt-oss-120b · JSON Mode)"]
  DB["Supabase PostgreSQL\n(leads & lead_messages)"]

  UI <-->|REST / JSON| API
  API <-->|Analysis & Grounded Chat| GROQ
  API <-->|Server-side Service Role| DB
```

All API keys (`GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) stay **strictly server-side** inside Next.js API routes and are never exposed to the browser.

---

## Prioritization Rubric (0–100)

The AI assigns every lead an integer score from `0` to `100` using a four-factor rubric defined in [`src/lib/groq.ts`](src/lib/groq.ts):

| Factor | Weight | Scoring Guide |
|---|---|---|
| **Buying timeline urgency** | `0–35 pts` | `<30 days` (30–35) · `1–2 months` (22–29) · `3–6 months` (12–21) · `6+ months / browsing` (0–11) |
| **Intent & readiness signals** | `0–30 pts` | Pre-approved, cash buyer, relocation, requested tour (24–30) · Active comparison (14–23) · Vague inquiry (0–13) |
| **Budget & requirement clarity** | `0–20 pts` | Realistic budget & clear specs (15–20) · Somewhat flexible (8–14) · Vague or market mismatch (0–7) |
| **Objection manageability** | `0–15 pts` | Minor/solvable concerns (11–15) · Moderate hurdles like rate sensitivity (6–10) · Major budget gap/dealbreaker (0–5) |

- **Hot (`75–100`):** Immediate follow-up / schedule tour
- **Warm (`45–74`):** Nurture actively with tailored comparisons
- **Cold (`0–44`):** Low-touch follow-up or monthly digest

---

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling:** Tailwind CSS 3 (`Inter` + `IBM Plex Mono` with tabular numerals)
- **Icons:** `lucide-react`
- **Validation:** Zod
- **AI Inference:** Groq API (`openai/gpt-oss-120b`, OpenAI-compatible REST via native `fetch`)
- **Database:** Supabase (PostgreSQL via `@supabase/supabase-js`)

---

## Database Schema

Defined in [`supabase/schema.sql`](supabase/schema.sql):

- **`public.leads`** — Stores raw intake fields, structured AI outputs (`summary`, `customer_intent`, `key_requirements` JSONB, `objections` JSONB, `recommended_next_action`, `suggested_response`), and prioritization fields (`priority_score` with `0–100` check constraint, `priority_tier` in `Hot`/`Warm`/`Cold`, `urgency_reason`). Indexed on `(priority_score desc, created_at desc)` and `priority_tier`.
- **`public.lead_messages`** — Stores per-lead follow-up chat history (`lead_id` foreign key with `ON DELETE CASCADE`, `role` in `user`/`assistant`, `content`, `created_at`).
- **Row Level Security (RLS):** Enabled on both tables. Server API routes authenticate via `SUPABASE_SERVICE_ROLE_KEY`.

---

## API Endpoints

| Method & Route | Purpose |
|---|---|
| `GET /api/leads` | Returns all saved leads ranked by `priority_score` descending. |
| `POST /api/leads` | Validates intake form, analyzes via Groq JSON mode, saves to Supabase, returns the created lead. |
| `GET /api/leads/:id` | Returns a single lead and its ordered `lead_messages` chat history. |
| `DELETE /api/leads/:id` | Deletes a lead (cascades to its chat messages). |
| `POST /api/leads/:id/chat` | Persists the user question, sends full lead context + history to Groq, persists and returns the assistant reply. |
| `POST /api/leads/:id/updates` | Logs a raw call/update note, re-evaluates score/breakdown/subtext/action/reply via Groq, saves an audit trail entry in `lead_updates`. |
| `POST /api/leads/:id/rewrite` | Rewrites the lead's suggested response around a saved winning angle or counter-frame for an objection tag. |
| `GET / POST /api/playbook` | Lists saved winning angles and saves new winning angles under normalized objection tags. |
| `POST /api/clusters/brief` | Generates a shared Call Sprint context brief for a cluster of 2+ active `Hot`/`Warm` leads. |
| `POST /api/leads/seed` | Inserts 8 enriched sample leads (with overlapping objections, 2 `MISMATCH` leads, 2 multi-lead clusters, sample audit entries, and sample playbook angles) if `leads` is empty. |

---

## Local Setup

### 1. Prerequisites
- Node.js 18+ (tested on Node 24)
- A [Supabase](https://supabase.com/) project
- A free [Groq](https://console.groq.com/) API key

### 2. Install dependencies
```bash
npm install
```

### 3. Create the database tables
1. Open your Supabase project → **SQL Editor**.
2. Paste and run the contents of [`supabase/schema.sql`](supabase/schema.sql).

### 4. Configure environment variables
Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Fill in your credentials:

```env
GROQ_API_KEY=gsk_your-groq-api-key
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_MODEL=openai/gpt-oss-120b

NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-secret-or-service-role-key
```

> **Where to find the Supabase key:** In **Project Settings → API Keys**, copy your **Secret key** (`sb_secret_...`) from the new tab, or reveal **`service_role`** under **Legacy anon, service_role API keys**.
>
> **Groq free-tier tip:** `openai/gpt-oss-120b` gives the best analysis and reply quality. If you hit rate limits during heavy testing, switch `GROQ_MODEL` to `openai/gpt-oss-20b`.

### 5. Run locally
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
- Click **Load 6 sample leads** to immediately explore a prioritized pipeline (`Hot` / `Warm` / `Cold` across Bengaluru, Austin, Pune, and Chicago inquiries).
- Click **New lead** (and optionally **Fill sample**) to test live Groq analysis and persistence.
- Select any lead and ask the **Follow-up assistant** a question or click one of the quick prompts.

---

## Project Structure

```text
├── DESIGN.md                       # Visual palette, typography & anti-slop guidelines
├── .env.example                    # Safe placeholder template (no secrets)
├── supabase/
│   └── schema.sql                  # PostgreSQL tables, constraints, indexes & RLS
└── src/
    ├── app/
    │   ├── api/leads/
    │   │   ├── route.ts            # GET ranked list, POST intake + Groq analysis
    │   │   ├── seed/route.ts       # POST load 6 sample leads into empty DB
    │   │   └── [id]/
    │   │       ├── route.ts        # GET lead + chat thread, DELETE lead
    │   │       └── chat/route.ts   # POST grounded follow-up chat
    │   ├── globals.css
    │   ├── layout.tsx              # Inter & IBM Plex Mono font setup
    │   └── page.tsx
    ├── components/
    │   ├── LeadDashboard.tsx       # 3-panel master-detail workspace & filters
    │   ├── LeadBrief.tsx           # 5-second scannable lead brief & copyable reply
    │   ├── LeadCopilot.tsx         # Grounded per-lead follow-up chat
    │   ├── LeadIntakeModal.tsx     # New lead entry form + Fill sample helper
    │   └── PriorityBadge.tsx       # Hot/Warm/Cold tags & score block
    └── lib/
        ├── groq.ts                 # Groq API client, scoring rubric & grounded prompts
        ├── seed-data.ts            # 6 realistic real-estate demo leads
        ├── supabase.ts             # Server-side Supabase client singleton
        └── types.ts                # Shared TS types, Zod schemas & DB row mappers
```

---

## Design Philosophy

The interface follows a restrained, high-scan brokerage workbench aesthetic (documented in [`DESIGN.md`](DESIGN.md)):
- Warm neutral canvas (`#F6F5F1`), flat white surfaces (`#FFFFFF`), hairline borders (`#E2DFD7`), charcoal ink (`#191C1A`), and a single forest-green accent (`#1B4D3E`).
- `IBM Plex Mono` (`tabular-nums`) for scores, counts, and budgets so columns scan cleanly.
- No decorative sparkle icons, fake status dots, indigo SaaS gradients, or redundant card shadows.

---

## Security Notes

- `.env.local` and all `.env*` secret files are excluded via `.gitignore`.
- `.env.example` contains placeholders only — never commit real API keys or service-role keys.
- All Groq and Supabase calls execute exclusively on the server inside Next.js API routes.
