# AGENTS.md — read this first (every AI agent, every session)

This is **Playground App** (`SacredRebel/playground-app`, private), the Playground build shared by Paul and Mark. AI agents (the GPT agent first, Claude Code and others) do the building.

## What this repo is
- The **Playground app**: 3D globe, avatars, worlds, projects, tools, settings, voice agent. It was seeded on 2026-12-01 from `playground-cosmos-view` (the v1 Lovable prototype), copied as files with no history.
- It is the place where **Missions** (the regenerative mission library, proof of contribution and points) gets built.
- It **feeds lemuria.life** (`SacredRebel/lemuria-life`) through links, a shared contract and, later, one shared login. It also stands alone: it keeps its own data in its own Supabase project.
- The long-term backend is **Playground OS v2** (`SacredRebel/Playground-Os`, Rust on Holochain 0.6, Paul's repo). This app talks to its data through the adapter contract in `docs/missions/adapter-contract.v1.ts`, so the backend can switch from Supabase to Holochain later without rebuilding the app.

**Read `docs/ECOSYSTEM.md` first: Playground is the neutral platform, each community (Lemuria first) is its own repo. It wins over every other doc.**

Read next, in order: `docs/ARCHITECTURE.md`, then `docs/PLAN.md`, then `docs/missions/RUNBOOK-FROM-LEMURIA-PR29.md`.

## Hard rules
1. **Branch, PR, merge.** Work on a branch (`feat/…`, `fix/…`), open a PR, and merge it yourself once the build, tests and the phase gate pass. `main` deploys to Vercel. In `lemuria-life`, open PRs but never merge them yourself: its `main` is the live site.
2. **Wallet and Trading are live pages, on demo data and devnet only.**
   - Both pages show on every deploy (`src/lib/flags.ts`; `VITE_ENABLE_FINANCE_PAGES=false` hides them). Keep the switch.
   - Until there is written legal approval and Paul's go: devnet and test mints or clearly labelled demo data only. No real purchases, swaps or transfers, no custody of user funds, and real balances only when read from chain.
   - Every screen with demo numbers says so visibly.
   - LEMU mission rewards stay **off** in production (a flag that defaults to off) until legal approval. Points (XP) cannot be cashed in and never convert automatically to tokens.
3. **Never touch Lemuria's production database or its sale and treasury code.** This app has its own Supabase project. Never copy keys from lemuria-life.
4. **No secrets in the repo.**
   - No API keys, service-role keys, private keys or seed phrases in code, docs, commits, issues or PR text.
   - Browser code may use only public keys (the Supabase URL and the anon/publishable key) through `VITE_` env vars.
   - Everything else goes in Supabase function secrets or Vercel env.
5. **Real data is labelled real; everything else is labelled draft, demo or preview.**
   - Never show invented members, balances, progress, impact numbers or "live" status.
   - Missions stay `draft` until a person (a steward) approves each one.
6. **Privacy by default.**
   - Mission evidence is private, location data is stripped or made coarse, and public lists are opt-in only.
   - Collecting personal data needs a short privacy note in the app.
7. **Respect.**
   - No depiction or claim of real Indigenous ceremonies, regalia or nations.
   - No access missions on Black Mountain Ranch or other private land without written permission.
8. **The other repos.**
   - Changes to lemuria.life go as a PR in `lemuria-life` (not self-merged), following its own rules (its `CONTRIBUTING.md`, `AI_RULES.md`, all `scripts/check-*` and the consolidation change log).
   - Never push to `Playground-Os`.
9. **Done means shown.** Build as much as you can; the full roadmap is `docs/PLAN.md`.
   - Every PR description lists what changed, how it was tested (commands and their results), screenshots at 390 px and desktop for UI work, and what is not done.
   - `npm run build` must pass.
10. **Small and boring beats clever.** Reuse the existing components (shadcn/ui, Tailwind, the globe in `src/components/globe/`) and add no new framework without asking.

## Run it
```
npm ci
npm run dev        # http://localhost:8080 (see vite.config.ts)
npm run build
```

## Map
| Path | What |
|---|---|
| `src/pages/` | Home (globe), Avatar, Worlds, Projects, Tools, Create, Zomes, Settings, NodeDetail; Wallet and Invest (Trading) |
| `src/components/globe/`, `Globe3D.tsx` | the three.js / React Three Fiber globe |
| `src/components/avatar/` + `supabase/functions/generate-*-avatar` | avatar creation (several providers) |
| `src/contexts/` | theme, settings, modal, chat |
| `data/nodes.json`, `data/projects/` | demo globe data (mock, labelled as such) |
| `supabase/` | edge functions; `config.toml` still names the old Lovable project and must be replaced by this app's own project (see PLAN Phase 1) |
| `docs/missions/` | Mark's mission work brought over from lemuria-life PR #29: 200 draft missions, adapter contract, QA database reference, reward model (not approved), ops and editorial kits |
| `reference/playground-os-v2-ui/` | read-only copy of Playground OS v2's UI code (Holochain client, globe, mock seed) for the future adapter. Do not build from it. |
