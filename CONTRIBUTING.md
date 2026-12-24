# Contributing to Leadbook

Thanks for contributing! Here's how to get set up and keep changes clean for both human teammates and AI coding agents.

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
3. Copy `.env.example` to `.env.local` and fill in your `GROQ_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
   - Never commit `.env.local`.
   - Never put real credentials in `.env.example`.
4. Start the dev server:
   ```bash
   npm run dev
   ```

## Workflow
1. Branch from `main`:
   ```bash
   git checkout -b feat/short-description
   ```
2. Keep changes focused and small.
3. Verify before opening a PR:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
4. Open a pull request against `main` using the PR checklist.

## Common Changes

### Updating the lead or AI analysis schema
Update these files together so TypeScript, runtime validation, prompts, and seed data stay aligned:
1. `supabase/schema.sql` (and document the migration SQL in your PR description)
2. `src/lib/types.ts` (`CreateLeadInputSchema`, `LeadAnalysisSchema`, `Lead`, `LeadRow`, `mapLeadRow`)
3. `src/lib/groq.ts` (prompt schema and parsing)
4. `src/lib/seed-data.ts`
5. Relevant UI components (`LeadBrief.tsx`, `LeadIntakeModal.tsx`, `LeadDashboard.tsx`)

### Changing the prioritization rubric
Edit `ANALYSIS_SYSTEM_PROMPT` in `src/lib/groq.ts` and update the rubric table in `README.md` to match.

### Making UI / styling changes
Follow [`DESIGN.md`](DESIGN.md) — preserve the warm-stone palette, hairline borders, forest-green accent, and `IBM Plex Mono` tabular numerals.

## Working with AI Coding Agents
Keep [`AGENTS.md`](AGENTS.md) updated whenever architecture, env vars, API routes, or core conventions change.
