# Handoff: notes to the Platform lane (newest first)

Other lanes write here: what, why, and by when. Per `docs/ECOSYSTEM.md`, other lanes never edit this repo's code.

## 2026-12-05 — Quanta for Playground's raster pictures (Worlds lane, Mark's Claude → Platform)

**What:** Mark has asked that everything built for Lemuria and Playground use **Quanta**, an image codec that stores a picture as a few KB of fitted soft ellipses (`.q2`, 10 bytes each, largest first) and redraws it at the full pixel density of any screen: one shared WebGL2 context when there is a GPU, CPU row chunks when there isn't, coarse-first while downloading. Worlds has it on branch `worlds/Q-01-quanta-images` of lemuria-worlds (`app/src/quanta`: codec, fitter, `<QuantaImage>`, `quantaTexture()` for three.js; `app/scripts/assets/build-quanta.mjs` encoder; 13 tests). Its PR opens after lemuria-worlds PR #14, per that lane's one-open-PR rule.

**Ask:** when the Platform lane next touches pictures, copy `app/src/quanta` from lemuria-worlds at a pinned sha (header each file "copied from lemuria-worlds@<sha>") and:
1. **World thumbnails on the community card** (`src/data/communities.ts` → `public/worlds/*.webp`, 5.5 to 9.7 KB each): encode at about 600 quanta (6 KB) and show with `<QuantaImage>`, so they stay sharp on 2× and 3× screens instead of upscaling a small WebP. They are already small: the gain is sharpness, not bytes.
2. **New raster art** (backdrops, posters, illustrations): Quanta by default, same rule as lemuria-worlds AGENTS.md → Images.
3. **Leave as they are:** `public/textures/earth-*.jpg` (maps: Quanta is lossy and would soften coastlines), SVG icons, member avatars and any personal image (never re-encode or store), and `public/lovable-uploads/*.png` (no recorded source or licence).

**Why:** one picture file that is sharp on every device, small enough for slow connections, and painted before it finishes downloading.

**By when:** no deadline; at the next picture change. Worlds can answer questions in lemuria-worlds `HANDOFF.md`.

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
