# Architecture — Lemuria Life × Playground × Playground OS

## The three repos and how they play together

| Repo | Role | Tech | Data | Who builds |
|---|---|---|---|---|
| `lemuria-life` (lemuria.life) | **Front door**: story, vision, communities, LEMU token sale, newsletter. Sends people into Playground. | Vite + React + TS, Vercel, Supabase (production: sale, members) | Lemuria's own production Supabase. Never shared. | Paul (architect) and Claude Code; Mark through PRs |
| `playground-app` (this repo) | **The app**: account, avatar, globe, worlds, projects, missions, proof of contribution, points, badges. | Vite + React + TS + React Three Fiber, Vercel, its own Supabase | Its own Supabase project: profiles, missions, submissions, reviews, XP | Mark's GPT agent (heavy lifting), reviewed by Paul |
| `Playground-Os` | **Long-term backend**: decentralized identity (NodeID), nodes and projects zomes, later quests. | Rust on Holochain 0.6, Rust Axum bridge | Agent-centric source chains and DHT | Paul; paused until the map work is done |

```mermaid
flowchart LR
  L[lemuria.life\nstory · sale · newsletter] -- "Discover missions / Enter Playground\n(links, later shared login)" --> P[playground-app\nglobe · avatar · missions · XP]
  P -- "public catalog + verified-count API\n(read-only)" --> L
  P -- "adapter contract\n(today: Supabase)" --> S[(Playground Supabase)]
  P -. "same contract, later" .-> H[Playground-Os\nRust · Holochain]
  P -. "reward intake, OFF until legal + founder go" .-> R[LEMU reward service\n(lives with lemuria-life backend)]
  R -. "founder-signed transfer" .-> SOL[(Solana · existing LEMU mint)]
```

## The seam: the adapter contract
`docs/missions/adapter-contract.v1.ts` (written by Mark's agent, kept as the canonical interface) defines what the app asks its backend for:

- `listMissions`, `getMission`, `getMyMissions`, `acceptMission`, `submitEvidence`, `getProgress`, `getRewardStatus`;
- the `VerifiedContributionEvent` shape.

The app codes only against this interface (`src/lib/playground/adapter.ts`, to be created):

- **v1 implementation:** `SupabaseAdapter` (tables plus RLS plus SQL functions, using the tested QA reference in `docs/missions/qa/` as the pattern).
- **Later:** `HolochainAdapter` against Playground OS zomes. The reference client is in `reference/playground-os-v2-ui/src/holochain`.
- **Fallback:** `PreviewAdapter` (read-only draft catalog from `mission-seed.v2.json`, no accept or submit), used when no backend is configured. It is always visibly labelled "Preview".

## Data model (Supabase, v1)
- `profiles` (id = auth user, display name, avatar url, region coarse, public_opt_in).
- `missions` (id, version, status draft|published|paused|retired, category, title, steps[], success_criteria, evidence_requirements[], safety, permissions, region_scope, capacity, ends_at, xp, reviewer_role). Published versions are immutable.
- `mission_instances` (id, mission id+version, participant, state, revision, timestamps). Unique per participant per version.
- `evidence` (instance, revision, storage path in a **private** bucket, sha256, size and type).
- `reviews` (instance, revision, reviewer, decision verified|needs_changes|rejected, reason).
- `xp_events` (one per verified instance, append-only).
- `roles` (participant | steward | admin).

Rules:
- RLS on every table.
- State changes go only through `security definer` SQL functions or edge functions that check role and ownership. A participant can never review their own work.
- XP and rank are computed on the server, never trusted from the browser.

## Identity
- **v1:** Supabase Auth (email magic link, optional Google) in this app.
- **v2:** one login shared with lemuria.life.
  - **Option A:** lemuria.life links to `app.lemuria.life` (or `playground.lemuria.life`) and both use the Playground Supabase Auth for member features.
  - **Option B:** OIDC from one side to the other.
  - The builder designs and builds it in Phase 7 (default Option A); Paul confirms before it goes live.
- **v3:** an optional link to a Playground OS NodeID (proof of key control, consent, unlink). It is never required to browse or do missions.

## Integration with lemuria.life (done as PRs in lemuria-life)
1. **Missions preview section** on lemuria.life (home tab and `/technology` Playground card), with 6 mission cards, each linking into the app. It reads the public catalog from the app's public endpoint, or a static JSON snapshot if the app is down.
2. **"Enter Playground"** buttons on Home, Join, Technology and Member go to the app URL with `?from=lemuria` (no tokens in URLs).
3. **Newsletter (Living Earth):** one published mission a week, linking to the mission page in the app.
4. **Impact:** lemuria.life may show *verified* counts only (verified missions, distinct contributors), read from the app's public aggregate endpoint, with a minimum group size of 10 before showing any regional number.
5. lemuria.life keeps its own rules: the no-data-loss text inventory, design checks, and the pages consolidated and tabbed. Run all its `scripts/check-*` before opening a PR there.

## Never
- Trading, investment or wallet screens visible in production or linked from lemuria.life before legal approval (they stay behind the finance switch).
- Automatic XP → LEMU conversion.
- Rewards for buying tokens, referrals or sign-ups.
- Private evidence on a public chain or DHT.
- A second token or mint.
- Touching Lemuria's sale flags, treasury or checkout.
