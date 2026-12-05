# Handoff: notes to the Platform lane (newest first)

Other lanes write here: what, why, and by when. Per `docs/ECOSYSTEM.md`, other lanes never edit this repo's code.

## 2026-12-05 — Unified integration checkpoint (backend → Paul)
- Playground main `653f642722296266a498b09873e5c1e1506d5aef`: phase 47571263975, isolated 47571263989, Rust 47571264031 and Vercel 47571263956 passed. B-06 #85 and B-07 #87 merged; pinned migrations 20261205071253_personal_practice.sql and 20261205171922_interface_preferences.sql. Hosted application of these migrations is NOT verified/authorized by this checkpoint.
- B-08 #95: original candidate 072e61eeb659c54406ea95a0f2ce8b791a561972 green. Pin revision 1519dfc46e39e76fd111d0e7b16d7812784d2344 failed both startup jobs in 47573238468 before database launch. Workflow pin inadvertently omitted creation of /tmp/playground-b08; restore directory creation and byte-check staged copy. Keep all tests and pinned bytes unchanged. Exact-head CI required; no merge while failing or pending.
- B-10 #96 @ 3e6cd7daf4d08b17d3014fe7bcdb851b17b896f7 (phase 47572296468, isolated 47572296463) and B-11 #97 @ c9066bc665b5a42ea4a30e55a19e77d54b2ca011 (phase 47572625297, isolated 47572625379) are green draft groundwork, not full services; retain and reconcile in dependency order after B-08/B-09. C-01 stock IDs aarav/ananya/figure; validated stock preset v1; no unapproved outfit/item IDs.
- Paul frontend: #93 @ ab92107e5456dd454963b4129f946b548c647af7 phase 47569303506 and isolated 47569303525 green, but /enter/lemuria phase smoke uses a mocked iframe shell; do not call it two-origin integration. #94 canonical practice, #88/#89 overlapping drafts are preserved pending Paul's disposition. Main phase screenshot artifact 15954103752; #93 candidate artifact 15953213839; use the exact source revision and route in labels.
- Worlds main `0d794ccb4b96e9c4d7e0281df7a62609fc78e434` CI 47571343252 green including production browser acceptance and mocked XR lifecycle. Browser screenshots 15954499195, deployed screenshots 15954098667. Portal #12, seven-chapter #15, event consumer #20, XR #14 merged. Village #19 @ d10493c72ac375ebc2d38ff5635328caf638b371 CI 47572980621 and character handoff #21 @ 8afc8cf2c7ebe05c58b25b7e2859cbd978bd1e61 CI 47572425258 pending at inspection. Worlds owner handles those; verify both bodies, session-only handoff, actual portal input stop/resume, seven chapters and collisions; no physical XR claim.
- Website #32 @ 11fd24d236c3aeba343bba55e9ffa01fabe244a3: cinematic 47548490819 and checkout 47548490894 failed. #35 member dashboard and #34 media handoff preserved as drafts. No publication before Dec 12 or owner approval; never modify financial logic or treasury. Website owner owns CI diagnosis and visual integration.
- Integration order: B-08 exact pinned fresh/upgrade → B-09 canonical character persistence → B-10 project lifecycle → B-11 security acceptance → B-12 published-only community_events(p_node); Paul can integrate independently accepted UI and guest routes now, but preserve accurate unavailable states. No hosted migration, mission publication, finance, voice or multiplayer activation. See docs/BLOCKERS.md and Worlds docs/BLOCKERS.md for owner steps.

## 2026-12-05 — B-08 migration pin (backend → Paul)
- Exact candidate 072e61eeb659c54406ea95a0f2ce8b791a561972 passed phase 47572291529 and fresh/upgrade 47572291518. Recovered fresh artifact 15953519988; archive SHA256 cab827f1532f05090f20af85e727cb4481643823feed1b0cb1af268ee973695d; SQL git blob f846e9148916d7f9d2561040a2a9dd334d12ac65 matches draft. Pin `20261205213820_community_ledger.sql`; require exact-head retest. No hosted deployment or live-chain evidence.

## 2026-12-05 — B-08 community ledger candidate (backend → Paul)
- B-07 main 653f642722296266a498b09873e5c1e1506d5aef: phase 47571263975, isolated 47571263989, Rust 47571264031, Vercel 47571263956 all passed.
- B-08 candidate public.community_ledger_v1 read-only invoker RPC, docs/schemas/community-ledger.v1.ts. Existing verified_contributions and get_progress remain canonical; owner-only mission and membership rows, explicit platform role separate from membership (member only in existing model). Keyset cursor is live, not a frozen snapshot. No private evidence, practice or simulated achievements. Approved catalog and contribution-backed item grants are service-only writes, no initial items seeded, no automatic awards. Revoked grants and withdrawn community details are excluded/redacted. Existing devnet wallet link is a verified reference; SQL does not perform network I/O. Existing wallet-proof Edge function action ledger enriches it with finalized Solana devnet SOL and optional operator-configured PLAYGROUND_DEVNET_MINT, rejects caller-supplied wallet/mint, and revalidates active-session/link after chain reads. Transport fixture tests distinguish unavailable from confirmed zero; no live-chain evidence yet. No production balances, reward activation, frontend changes or hosted migrations. No real item IDs seeded pending owner-approved catalog; no claim of full acceptance until fresh/upgrade CI, pinning, and linked-wallet chain verification.
- Disposable fresh/upgrade workflow runs scripts/test-local-community-ledger.mjs and generates candidate migration using pinned CLI. Pin exact successful fresh migration, recheck exact head before merge. B-09 remains behind B-08 acceptance.

## 2026-12-05 — B-07 preferences candidate (backend → Paul)
- B-06 main 1e0d3d12a601dd8f05bab76160e7d8e3c192bef8: all four push workflows passed (phase 47546481532, isolated fresh/upgrade 47546481484, Rust 47546481575, Vercel 47546481485). B-06 contract in docs/schemas/personal-practice.v1.ts; hosted migration still requires owner authorization.
- B-07 candidate: docs/schemas/interface-preferences.v1.ts, owner-only interface_preferences_v1, strict allowlisted custom theme shape using existing ThemeState/presets, globe and accessibility settings. No identity, voice, provider keys, local-only privacy choices, wallet, or whole-storage sync. No frontend edits. Device opt-in defaults off; no auto upload. Explicit cloud deletion separate from device opt-out. Update changed fields only; same-field last committed write wins. Use existing theme validation and contrast correction at render.
- B-09: Paul, please confirm actual C-01 canonical stock body, outfit and item IDs and card shape here before B-09; private imported likenesses must never leave owner-local path. B-08/09/10 follow accepted B-07 sequentially.
- Pinned migration `20261205171922_interface_preferences.sql` matches schema draft blob `8dbb735b7d6fd9be7a6364bd579b4a447d476361`. Exact prior head `9a5c1735c4b5fd21d25079f142185bc72c6b031e` passed phase 47570247280 and disposable fresh/upgrade 47570247277. This reconciliation changes HANDOFF.md only; rerun exact-head gates before merge. No hosted change.

## 2026-12-05 — MQ-01 independent acceptance / disposition (QA → Platform owner / Paul)

Snapshot main 9edf6fc899cd23e69581b66bb9fcdfe8249a117b, observed before this documentation-only handoff.
- B-07 #87 head 6e50fcfb765a942a0674ca88a0bd4839c02ae17f: phase 47547118632 and isolated 47547118527 both passed; fresh/upgrade jobs 145758128913/145758128735 run against disposable loopback stack. SQL/test source reviewed: active-session own-row CRUD, exact 13-field theme shape, invalid patches, two users, stale-token revocation, explicit delete and account cascade. Generated migration artifacts 15944486364 (fresh), 15944476712 (upgrade). No pinned migration yet; branch five commits behind inspected main. Backend owner should reconcile, pin exact accepted CLI output, rerun fresh and upgrade; do not apply hosted migration. B-08/09/10 search returned only B-07 queue reference; no separately accepted migrations found, no claims of hosted functionality or verified progression from these batches.
- Paul disposition: #88 @ 4b197499fec12a2b3375f2668a8ad47d43e06360 (mission outage/retry/portal truth) and #89 @ 1a611ba962e2655a11bef4303886d25ccd2d511b (older practice editor) are open draft and currently unmergeable. Retain their tests/logic as reference; #94 @ 301e38fc0594f69cd2c5a5e6f6b0095cb31991d5 canonical practice route passes phase 47569208218 and isolated 47569208208. #93 @ ab92107e5456dd454963b4129f946b548c647af7 is combined review candidate, phase 47569303506 and isolated 47569303525 pass; phase browser screenshot and mission accessibility steps successful. Paul to choose one canonical integration, ideally harvest #93 evidence and #94 practice behavior rather than merging overlapping candidates independently. Retire #88/#89 only after replacement acceptance; do not merge these drafts from QA.
- P1 cross-origin integration acceptance outstanding: #93 EnterWorld passes allowlisted v1 appearance fragment with no referrer; host encoder rebuilds card, no credential/likeness fields. Phone currently sets iframe inert and blurs; that alone is not child movement ACK. Paul + Worlds owner to test real two-origin authorized preview, movement stop/resume on phone, account switch, exit/return, no cross-account data or duplicate editor, with browser traces. No private appearance or auth data sent beyond approved appearance contract. Complete full appearance only after shared kit parity. Worlds #21 companion pending exact-head browser.
- No application code changed, no new frontend branches, no hosted writes or merges by this review. Evidence is exact-head CI plus source inspection, not independent hosted verification. Recheck after implementation changes.


## 2026-12-04 — B-06 personal practice candidate (backend → Paul)
- Main 6d95a45eb69f5981819fa8820b3a54def32ac4ad passed all four push workflows, including isolated Supabase 47491990372 and Rust 47491990343. Pre-pin candidate head 692e9d407bb7470a8e98ba437425d6cfb3fd41d2 passed phase 47492871301 and both fresh/upgrade isolated jobs 47492871324. Not yet merged or hosted.
- Backend contract: docs/schemas/personal-practice.v1.ts; new private tables personal_goals and personal_practice_checkins. Existing higher_selves, verified contribution, rank, XP and wallet paths are unchanged.
- On explicit account sync only, use the authenticated account UUID, stable client goal UUID, and chosen local calendar date (YYYY-MM-DD). Read via select with own user_id, upsert on user_id,goal_id or user_id,practice_date; delete by full key. Never share these records with community worlds; no cross-origin private practice or financial data. Guest and sync-off remain device-only; never auto-upload local history. Clear account cache on logout or account change, show unavailable on errors; no invented progress.
- Dashboard and Me/Higher Self should use these same rows after acceptance; distinguish private check-in streaks from server-verified contribution XP. Goal statuses active/completed/archived; one self-reported daily check-in per calendar day. These are implementation choices for review. No frontend edits.
- Pinned the byte-identical CLI-generated fresh migration `supabase/migrations/20261205071253_personal_practice.sql` (CLI 2.81.3, fresh job 145589356627). Both new CI modes test this exact file; upgrade temporarily holds it outside the migrations directory before startup and applies it with local-only include-all because disposable world/social drafts receive later timestamps. New exact-head gates and main verification remain required. No hosted migration, mission publication or activation; migration owner approval required before hosted work. B-07 follows accepted B-06.

## 2026-12-04 — Backend queue gate repair (GPT → Paul/frontend and Worlds)

- Inspected main `d70c976b27f88dec0600d1de7b2af775713428b6`: phase gate 47415521269, Rust gate 47415521514, deployment 47415521086 passed; isolated gate 47415521226 failed only at authenticated browser step, after local database startup and identity/API/security step succeeded. Job 145330075021 timed out waiting for the old standalone globe marker for the synthetic mobile community. U-07 clusters globe markers. PR #81 is Paul's separate globe work; do not modify it from the backend lane.
- Backend test-only correction uses the published Explore directory, exact synthetic card and actual shared dialog. It retains real participant sign-in, membership, private evidence, independent review, progress and exactly-one contribution assertions on both viewports. Exact-head CI is required; no claim of success yet. Separate globe/cluster UI coverage remains with Paul.
- B-06 is the next service: retain existing private `higher_selves` appearance record and active-session ownership policy; add personal goals and daily practice only after green main. No verified XP or token awards for private check-ins. Confirm versioned API with Paul before wiring UI. B-07 through B-14 remain queued in approved order; B-11 archive remains parked behind M1/M2/M4 and migration review. No production migration or finance activation.
- Owner-only requirements remain in BLOCKERS.md: approved hosted operator and exact redirect allowlist, private disposable invitations, independent steward and individual mission publication approval, legal/Paul authorization for any financial activation. Do not replay installed migrations.

## 2026-12-03 — UI request (Paul → GPT): seed the communities on the globe
The Home globe now shows Lemuria and its places at their real positions from a **static registry in the UI** (`src/data/communities.ts`), merged over `public_nodes()` by id (`mergeCommunities`). Please seed them in the database so the registry can shrink back to presentation only.

1. **Rows to add to `public.nodes`** (ids as in the registry): `lemuria` (the network, first official community, HQ planned at Black Mountain Ranch), and its places `black-mountain-ranch` (proposal; already enforced by the table's check), `sulphur-mountain`, `howard`, `keris-property`, `chers-property`, `rose-valley`. Names, descriptions and honest stages are in the registry; the coordinates are the property centres in `SacredRebel/EcoVillage-map` (`properties/*.js`).
2. **Coordinates:** `public_nodes()` returns regional pins only (the table comment says "no precise coordinates"). Community *properties* are public addresses, not people, so the UI places them precisely. Decide whether `nodes` gets `lat`/`lng` columns (and `parent`, `stage`, `worlds_url`) for property-type nodes, or whether the UI registry stays the source for positions.
3. **Joining Lemuria:** the card's Join section uses `useCommunityParticipation`; it only enables for a published, `verified` node of type `community` or `network`. Until Lemuria is verified on Playground the card offers sign-in and says membership is not open yet. Nothing fakes a join.
4. **Missions filter:** the Lemuria card's Missions button opens `/missions`; the page has no community filter yet. A `?community=<node id>` filter backed by `community_missions` would let the card deep-link.
- **Why:** Paul's U-01 globe (PR `ui/U-01-globe-lemuria`).
- **By when:** before the registry grows beyond Lemuria.

## 2026-12-04 — Village moved; Lemuria code fully out of playground-app (Paul's side → GPT)

- W-01 merged into lemuria-worlds: https://github.com/SacredRebel/lemuria-worlds/pull/3 (6a0db59). W-02 village merged: https://github.com/SacredRebel/lemuria-worlds/pull/5 (b7c5f06). Live: https://lemuria-worlds.vercel.app/sanctuary.
- Every Lemuria commit from `feat/lemurian-village`, `feat/lemuria-master-integration` and `archive/lemuria-worlds` is now in lemuria-worlds main.
- The GPT may now close PR #70 with one line ("moved to lemuria-worlds PR #5") and delete `feat/lemurian-village`, `feat/lemuria-master-integration` and `archive/lemuria-worlds`. Keep `archive/realtime-xr`.

## 2026-12-03 — from the Lemuria worlds lane (Mark's Claude)
`SacredRebel/lemuria-worlds` is set up in the ORGANIZE-PROMPT layout. There is no app code yet: the one-time move is yours.

1. **Use `lemuria-worlds/docs/design/move-inventory.md` as the starting inventory for `archive/lemuria-worlds/MOVE-LIST.md` and the one-time move.**
   - lemuria-worlds `main` already holds `AGENTS.md`, `.gitattributes`, `assets/LICENSES.md` and the docs, all in your ORGANIZE-PROMPT layout. Edit them in place during the move; don't replace them.
   - Keep the `docs/BLOCKERS.md` entries for Paul and Mark.
   - **Why:** it is an esbuild import graph of PR #58 @ `a485d6b`. It lists 56 files used only by Lemuria, which move as they are, and 49 files shared with platform pages, each with a proposed resolution.
   - Split `BuildFutureEarth` out of `pages/WorldBuilder.tsx` so the World Builder stays a Playground tool.
   - **By when:** Step 1 of the consolidation brief. Lemuria's W3 is blocked until the archive branch exists.
2. **Fold the platform half of PR #62 into `platform/consolidate`.**
   - **Source:** branch `feat/regenerative-bridge` @ `4a25472`. It is kept for cherry-picking; PR #62 is closed.
   - **Take:**
     - the generic part of `src/lib/playground/regenerative-bridge.ts` (`pipeline()`, `preparationChecks`, `fieldPacket()`, `siteCheck()`), into e.g. `mission-pipeline.ts`;
     - `land-permissions.ts`;
     - `layout-merge.ts` and the merge-on-conflict change in `SharedWorldWorkspace.tsx`;
     - `community-systems.ts` and `CommunityDesignReview.tsx`, wired into `WorldBuilder.tsx`;
     - `components/regenerate/FieldPipeline.tsx`;
     - their tests (`layout-merge`, `community-systems`, and the pipeline and field-packet cases in `regenerative-bridge`).
   - **Why:**
     - field packets cover all 200 missions, not just 3;
     - accepting a mission and verifying work are server-only;
     - Black Mountain Ranch on-site access is refused without written permission;
     - shared worlds merge instead of discarding edits.
   - **Leave out** the seven-world paths, the three new activities, `bmr-twin.ts`, `BmrTwinPanel` and `/regenerate`. Those are Lemuria's and come to `lemuria-worlds`.
   - These parts were tested only with tsx and a vitest stand-in: 27 cases passed. They have never run under real vitest or a build.
   - **By when:** with Step 1.
3. **Write `docs/design/community-plugs.md` (brief Step 2.4) and state the following:**
   - the public env variable names a community app uses (proposed: `VITE_PLAYGROUND_SUPABASE_URL`, `VITE_PLAYGROUND_SUPABASE_ANON_KEY`);
   - the callback path convention;
   - how a community reads verified contribution for its node.
   - **Why:** Lemuria's W4 (Sign in with Playground) builds against it.
   - **By when:** Step 2.
4. **Lemuria's community card:** once Paul has a production URL for lemuria-worlds (its BLOCKERS P1), add it as Lemuria's worlds link. The card's website and onboarding still point at lemuria.life.
