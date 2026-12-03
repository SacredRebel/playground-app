# Ecosystem roadmap — 3 December 2026
Source of truth: [ECOSYSTEM.md](ECOSYSTEM.md); [organize sequence](prompts/ORGANIZE-PROMPT.md). Planning baseline, not release claims. Founder demo target: 12 December 2026.

**Playground is the doorway and the passport. Each community is its own world behind its own door.**
Create one Playground account; discover communities, people and projects on a realistic Earth globe.
Each community has its own look, game, assets, data and repo; connect through Sign in with Playground, community card, and missions and contribution.

| Repository | Purpose / stack | Data / production URL |
|---|---|---|
| [playground-app](https://github.com/SacredRebel/playground-app) | Neutral passport, globe, door, shared engines; React 18.3, Vite 5.4, TS 5.5, Three 0.176, R3F 8.18 | Dedicated Supabase, public card/authorized identity and contribution; Vercel main only, canonical URL/deploy to be verified by A1/Paul |
| [lemuria-worlds](https://github.com/SacredRebel/lemuria-worlds) | Independent Lemuria game; same stack/version baseline as Playground; Blender/GLB LFS | Community private data stays separate; shared data via plugs only; not deployed, URL pending Paul |
| [lemuria-life](https://github.com/SacredRebel/lemuria-life) | Website, onboarding and member dashboard; React 18.3, Vite 5.4, TS 5.8, Capacitor 7.4 | Existing separate site data; https://lemuria.life (canonical, not a new deployment claim) |
Long-term backend: Playground-Os (Rust/Holochain 0.6); spec only, no pushes.

| Milestone | Acceptance | Repos | Depends on |
|---|---|---|---|
| M0 Consolidate and transfer | #67 merged, exact-head CI green; archive transfer validated in independent repo, path ledger and LFS/license checks, preserve archive until verified | P,W | #67; approved publishable asset provenance |
| M1 Playground live | Invited sign-in on actual URL; realistic globe with database nodes; node → card → Visit and join; one full participant/steward mission flow on live DB | P | M0 transfer, P-01/02/03, authorized hosting/auth/steward |
| M2 Lemuria worlds standalone | Independent build and walkable Sanctuary + at least one of seven worlds, concept card, shared sign-in on approved URL | W,P | M0, P-03, approved hosting/redirects/assets |
| M3 Door end to end | After 12 Dec only: site onboarding uses shared sign-in; dashboard opens worlds; membership reflected in Playground | L,P,W | M1,M2, sale freeze lifted, Paul review |
| M4 Second community proof | A non-Lemuria demo uses all three plugs without changing Playground code | P, external demo fixture | M1,M2, stable plug contract |
| M5 Together in worlds | Restore archived multiplayer/voice/XR as reusable shared engines; two-user/outsider security, mute/consent, reconnect and headset/phone acceptance | P,W | M1,M2,M4; A2 migration serialization |
| M6 Holochain identity | Optional consented NodeID link/unlink, proof of control, adapter tests and Playground-Os spec delivered | P | M1, stable identity contract, local conductor |
| M7 Rewards | Devnet-only tested signer/reconciliation/kill switch; live activation separately gated by written legal approval and Paul's go | P | M1, verified contributions; no automatic XP conversion |

| Agent (role, not a running process) | Owns | Prefix / first task |
|---|---|---|
| A1 Platform (Mark GPT) | P: shell, src/App.tsx, shell pages, src/components/globe; coordinating PR/CI | core/ P-01 |
| A2 Missions | P: src/lib/playground/missions*, mission pages; sole supabase/migrations owner | missions/ P-02 |
| A3 Identity/plugs | P: src/lib/plugs, identity code, docs/schemas, docs/design/community-plugs.md | plugs/ P-03 |
| A4 Worlds (Mark Claude after move) | W: app/, community card; one-time transfer by Mark GPT before handoff | worlds/ W-01 |
| A5 Assets | W: assets/, LICENSES.md, Blender/export pipeline (request app integration from A4) | assets/ W-02 |
| A6 Site (Paul Claude) | L: approved onboarding/dashboard paths under site rules; draft only | per site rules L-01 |
Mark maps remaining roles to real agents; do not assume they are launched. P=playground-app, W=lemuria-worlds, L=lemuria-life. A4 needs A3 plug kit; A5 needs verified move; A6 needs M1/M2 and date gate; A2 serializes all schema work. A1 coordinates shared shell routes; cross-owner changes through HANDOFF.md (newest first: from/to/what/why/by when).

One worktree per agent, one branch per task (<prefix>/<task-id>-<short-name>), one open PR per agent, no stacked PRs; rebase on main, merge only exact-head green CI + acceptance, delete merged working branches same day when permitted. Existing ECOSYSTEM repo/lane PR limits take precedence until Paul reconciles parallel PR policy; serialize merges and do not open overlapping PRs. Fix/revert broken main first. Weekly or milestone comment on Strategy issue; owner-only actions in docs/BLOCKERS.md with click path; progress in docs/STATUS.md, test evidence in PR. No evidence dumps. Changes to plugs begin with A3 contract then both sides.

Guardrails: no secrets or private data in commits/PR/chat (public browser configuration only, server secrets in Supabase functions); devnet/test mints only, finance/reward activation off; forward-only live DB after CI, RLS and independent steward review; no site merge before 12 Dec or sale/checkout/treasury/database edits; Demo labels and verified DB truth; no real ceremonies/nations, private-land missions without written permission or likeness without consent; Black Mountain proposal; licensed assets only, no paid services/accounts or Playground-Os pushes. Neutral platform and community-specific design, reuse existing components.

Detailed tasks: [Platform](ROADMAP.md) · [Worlds](https://github.com/SacredRebel/lemuria-worlds/blob/main/docs/ROADMAP.md) · [Site](https://github.com/SacredRebel/lemuria-life/blob/main/docs/ROADMAP.md) (draft until approved).
