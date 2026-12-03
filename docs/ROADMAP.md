# Playground roadmap — 3 December 2026
Read ECOSYSTEM.md and ECOSYSTEM-ROADMAP.md first. PR #67 merged at e3f4a195; exact-head c505219c phase, isolated Supabase and Rust gates succeeded (runs 47220570611, 47220570887, 47220570813). Deployment and world transfer are not proven.

## Current assignments (after roadmap PR and transfer gate)
A1 P-01 neutral shell/globe/live auth coordination; A2 P-02 mission acceptance; A3 P-03 plug contract. Before building, Mark GPT completes W-01 one-time move, retaining source until verified. No new feature PR while roadmap or preceding gate remains open. A1 owns shell routes; A2 owns mission code and every migration; A3 owns identity/plugs. Shared paths need HANDOFF request. Worktrees ../playground-app-core, ../playground-app-missions, ../playground-app-plugs.

Stack declared package ranges: React 18.3.1, Vite 5.4.1, TS 5.5.3, Three 0.176.0, R3F 8.18.0, Drei 9.102.3, Supabase JS 2.49.5, React Router 6.26.2, Tailwind 3.4.11; npm lockfile authoritative. Dedicated existing Supabase (no reset); Vercel main; live URL pending verification. Assets: generic globe and base avatar/rig/motions, private GLB import, generic World Builder; 200 mission drafts and contribution engine; archive/realtime-xr parked. Lemuria-specific art remains archived for transfer, not platform features.

## Tasks
Every row requires exact-head phase gate, applicable disposable DB/Rust checks, npm ci, npm run typecheck, npm test, npm run build; UI screenshots at 390px and desktop in PR. No live writes before authorized CI-approved incremental deployment.
| ID | Outcome | Owner | Branch | Acceptance (additional) | Depends |
|---|---|---|---|---|---|
| P-00 | Ecosystem and platform roadmap | A1 | core/P-00-ecosystem-roadmap | Both docs resolve; Strategy issue links all PRs | #67 |
| P-01 | Neutral globe, nodes and door; verify authorized deployment and invited login | A1 | core/P-01-globe-door | Browser desktop/mobile: sign in, zoom, select DB node, legend, card, Visit and join; clearly labelled demo; record exact deployed URL/commit | P-00,W-01,P-03 contract; owner auth/hosting |
| P-02 | One verified contribution end to end; link community mission and show XP/badge | A2 | missions/P-02-live-mission | Disposable fresh/baseline-upgrade SQL tests: RLS, unauthorized/self-review denied, duplicate submit/review idempotent; invited participant + independent steward on approved live DB, XP once after reload; all other drafts stay drafts | P-00,W-01,P-03; steward and authorized operator |
| P-03 | Three-plug versioned contract and copyable small kit; no community private data | A3 | plugs/P-03-community-contract | Schema fixtures pass; reject malformed cards, redirect allowlist, expired/replayed auth, token-free URLs, unauthorized membership writes; sample mission read/verified contribution round trip | P-00,W-01; A2 for any migration |
| P-04 | Second community proof using existing registry and plugs, no platform source changes | A3 | plugs/P-04-second-community | Register clearly labelled demo card through approved interface; distinct site joins, linked mission verified; git diff shows no platform code change for onboarding fixture | M1,M2,P-03 |
| P-05 | Restore archived neutral realtime, voice, XR engines (not Lemuria UI) | A1 | core/P-05-realtime-xr | Two authenticated users + outsider, revocation/reconnect, moderation, consented microphone/mute, concurrent edit conflict; browser fallback; actual headset/phone checks or explicit blocker | M1,M2,M4; A2 sole migration PR, A3 interface |
| P-06 | NodeID adapter + Playground-Os spec, optional linking | A3 | plugs/P-06-nodeid-adapter | Local conductor contract parity, signed challenge replay rejected, unlink/consent; no pushes to OS | M1,P-03 |
| P-07 | Devnet reward QA and flags | A2 | missions/P-07-devnet-rewards | Test-mint signer, duplicate prevention, reconciliation, failure/kill switch; production flags off, no XP conversion | M1; live activation only legal + Paul |
| P-08 | Release regression and accessibility | A1 | core/P-08-release-gate | Complete journey, screen-reader/keyboard, mobile performance, deploy rollback runbook; observed screenshots and no new secrets | M1-M7 applicable; rewards may remain off |

Human actions: existing docs/BLOCKERS.md (Vercel owner, exact Supabase redirects, private invites, steward, legal). Weekly/milestone update only Strategy issue. If task blocked, document dependency, never mark done from a mock.
