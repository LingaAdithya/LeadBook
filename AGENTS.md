# AGENTS.md

Shared context and working rules for AI coding agents collaborating on **Leadbook**.

## Project Snapshot
- **Purpose:** Real-estate lead triage desk — intake inquiry → Groq structured analysis & priority scoring (`0–100`, `Hot`/`Warm`/`Cold`) → Supabase persistence → scannable 3-panel UI + grounded per-lead follow-up chat.
- **Stack:** Next.js 14 (App Router), React 18, TypeScript (strict), Tailwind CSS 3, Zod, `lucide-react`, Groq API (`llama-3.3-70b-versatile` via native `fetch`), Supabase PostgreSQL (`@supabase/supabase-js`).
- **Source of truth docs:**
  - Product & setup: [`README.md`](README.md)
  - Visual & anti-slop UI rules: [`DESIGN.md`](DESIGN.md)
  - Database schema: [`supabase/schema.sql`](supabase/schema.sql)

## Architecture Map
- `src/app/api/leads/route.ts` — `GET` ranked leads (`priority_score desc`), `POST` validate → Groq JSON analysis → insert to Supabase.
- `src/app/api/leads/[id]/route.ts` — `GET` lead + ordered `lead_messages`, `DELETE` lead (cascade deletes messages).
- `src/app/api/leads/[id]/chat/route.ts` — `POST` persist user message → Groq grounded reply using full lead context + last 12 messages → persist assistant reply.
- `src/app/api/leads/seed/route.ts` — `POST` insert 6 demo leads **only** when `leads` table is empty.
- `src/lib/groq.ts` — OpenAI-compatible Groq client (`GROQ_API_KEY`, `GROQ_BASE_URL`, `GROQ_MODEL`), 4-factor scoring rubric, Zod-validated JSON parsing, grounded chat prompt.
- `src/lib/supabase.ts` — Lazy server-only Supabase singleton (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
- `src/lib/types.ts` — Shared Zod schemas, TS interfaces, and DB row mappers (`mapLeadRow`, `mapMessageRow`).
- `src/components/` — Client UI: `LeadDashboard`, `LeadBrief`, `LeadCopilot`, `LeadIntakeModal`, `PriorityBadge`.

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

## Known Scope / Future Work
- No user authentication yet (single shared workspace via `SUPABASE_SERVICE_ROLE_KEY`). For multi-user production deployments, add Supabase Auth, `owner_id`/`team_id` columns, and scoped RLS policies in `supabase/schema.sql`.
