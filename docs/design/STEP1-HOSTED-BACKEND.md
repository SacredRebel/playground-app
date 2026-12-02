# Step 1 — hosted Playground backend readiness
Current baseline: phases 1–7; latest main 5f3acd1 (main-only deployment). Only phases 1–7 are in scope. No changes to Lemuria Life, its databases, the Vercel deployment workflow, or vercel.json. Do not merge stacked phases 8–10 yet.

## Verified baseline
- Main isolated Supabase gate passed: https://github.com/SacredRebel/playground-app/actions/runs/46760381967 — two-account Auth, session revocation/expiry, profile and Higher Self, 200 draft import, immutable publication, private JPEG re-encoding and permissions, independent appeal, exactly-once XP, team/consent, public aggregates and SQL grants.
- Existing main deploy passed 46772942564, alias https://playground-app-main.vercel.app. Later PR deploy failed daily quota; owner has removed PR-triggered deployments. Current backend code gate and isolated DB gate both passed on 907cf958.
- Connected Supabase inventory shows only Lemuria Life and Lemuria Life Testing. Owner supplied exact ref prxxjicrzhfosqggqtup; direct lookup still permission denied. Do not apply any migration to the existing projects.

## This PR
- Idempotent first-authenticated-load private profile bootstrap (no user metadata or privilege changes); RLS is the boundary. Existing profiles unchanged.
- Six retired prototype avatar functions fail closed, with no provider requests or cost; the direct supported DiceBear client remains. The evidence-photo function is the active seventh endpoint.
- Local gate uses committed migrations only; no missing file generated as a fallback. Checks evidence bucket existence, MIME/size, and RLS of all public tables.

## Hosted application checklist (blocked until authorized project is visible)
- [ ] Paul: grant this agent's Supabase connection access to that project. Confirm name, organization, healthy status and fresh/known migration history.
- [ ] Read migration history, apply only missing exact committed migrations in chronological order; confirm each and stop on error. Seven files on main: identity 20261201180501, higher_self 20261201182705, missions 20261201183432, contribution 20261201184749, progression 20261201185026, nodes 20261201190557, public_bridge 20261201190735. No Phase 8+.
- [ ] Run rollback-only SQL security checks; inspect RLS/grants/advisors and private JPEG-only playground-evidence bucket created by contribution migration. Do not run destructive local fixture scripts against hosted project.
- [ ] Deploy seven reviewed function directories, keep legacy six disabled. Confirm no server credentials appear in client code/logs. Configure exact approved Vercel origin(s) in PLAYGROUND_ALLOWED_ORIGINS for evidence-photo; no broad wildcard CORS.
- [ ] Production Vercel alias verified in deploy record; confirm any project-scoped preview pattern actually used. Set Auth site URL and redirect allowlist to these, including /account; do not allow every *.vercel.app. Confirm OAuth provider only if configured.
- [ ] Import the 200 draft rows from docs/missions/mission-seed.v3.json via reviewed SQL or authorized service-only process. Do not alter existing published versions. Five candidates: water-01, energy-04, community-04, education-03, technology-01. Publication needs independent verified steward, capacity/deadline and permissions; confirm exact operational values, XP only, no token amounts. No private land missions without written permission.
- [ ] Publish public proposal for Black Mountain Ranch only with accurate status and coarse geography. Other community records require source/consent; do not mark unverified projects verified or invent geolocation. Existing nodes schema guards BMR proposal and requires opt-in/consent for visibility.
- [ ] Paul: provide steward's actual email privately, confirm the account exists and verified ownership; grant steward only to exact confirmed user UUID. No role guessed from email/domain or user metadata. No personal data in seeds.
- [ ] Test fresh participant sign-in, profile auto-bootstrap, read routes, and evidence flow with separate real test steward/participant. Verify no console errors; attach production screenshots and exact deployment URL. Do not claim live until verified.
- [ ] Before any merge, record build/typecheck/Vitest, mobile/desktop screenshots, preview/production status, and remaining blockers. Step 2 begins only after hosted backend gate is complete.
