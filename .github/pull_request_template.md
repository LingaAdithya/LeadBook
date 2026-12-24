## Summary
<!-- What changed and why? -->

## Verification
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run lint` passes
- [ ] `npm run build` passes

## Checklist
- [ ] No API keys, `.env.local`, or secrets committed (`.env.example` has placeholders only)
- [ ] UI changes follow [`DESIGN.md`](../DESIGN.md)
- [ ] If DB fields changed: updated `supabase/schema.sql`, `src/lib/types.ts`, `src/lib/groq.ts`, and `src/lib/seed-data.ts`
- [ ] Updated `README.md` / `AGENTS.md` if architecture, setup, or env vars changed
