# Organize prompt — Mark's GPT agent (3 December 2026)

Paste everything below the line.

---

Stop all new features. Your job now is to **organize**: one clean Playground repo, Lemuria's worlds moved into their own repo, and nothing mixed. Work through the steps below in order and don't skip ahead.

## Read first (on `playground-app` main)
1. `docs/ECOSYSTEM.md`: the architecture. It wins over every other doc.
2. `docs/prompts/CONSOLIDATION-BRIEF.md`: the detail for steps 1 and 3 below.

## The three repos and what each is for
| Repo | What it is | Who works there |
|---|---|---|
| `SacredRebel/playground-app` | **Playground, the neutral platform:** account, profile, wallet (devnet), base avatar, the globe with nodes, the node registry, the door into communities, the missions and contribution engine, XP and badges, Connect. No community's branding. | You (GPT) |
| `SacredRebel/lemuria-worlds` (new, empty) | **Lemuria's 3D worlds and game:** Sanctuary, the seven worlds, World Portal, the World Regeneration Game, Black Mountain (as a proposal), Future Earth, Lemuria's avatar outfits, Blender files. | You do the **one-time move** in step 2; then Mark's Claude owns it |
| `SacredRebel/lemuria-life` | Lemuria's website, onboarding, token sale, member dashboard and login. | Draft PRs only; nothing merged before 12 December |

**The rule for every file:**
- **Generic** (works for any community) → stays in Playground.
- **Lemuria-specific** (Lemuria's names, places, story, colours, temples, outfits, worlds) → `lemuria-worlds`.
- **If you're unsure, it's Lemuria.** Playground stays small and neutral.

## Step 1 — Consolidate playground-app
Do `CONSOLIDATION-BRIEF.md` Step 1 exactly:
1. Base it on `feat/world-regeneration-integrator` (PR #35, head `60c087e`), the source of the live database. Create `platform/consolidate` from it, rebased on `main`.
2. Fold the platform pieces in, in the brief's order, taking only the newest version of each.
3. Put every Lemuria-specific file on **`archive/lemuria-worlds`**, with `MOVE-LIST.md` listing each file and route. Put multiplayer, voice, XR and AR polish on **`archive/realtime-xr`**.
4. Get zero type errors and a green build, tests and screenshots, then merge to `main`.
5. Close the other 39 PRs, each with one line saying where its work went, and delete those branches.

**Done when:** the branches are `main`, `archive/lemuria-worlds`, `archive/realtime-xr`, and at most one working branch.

## Step 2 — Move Lemuria into lemuria-worlds (one-time move)
**Set up the repo with exactly this layout:**
```
lemuria-worlds/
├─ AGENTS.md                 rules: lanes and guardrails, copied from ECOSYSTEM.md; Mark's Claude owns this repo after the move
├─ README.md                 what it is, how to run it
├─ HANDOFF.md                notes between lanes, newest first
├─ .gitattributes            Git LFS: *.blend *.glb *.gltf *.bin *.fbx *.ktx2 *.hdr *.exr *.mp4 and assets/**/*.png|jpg|webp
├─ community/
│  └─ lemuria.card.json      Lemuria's community card (docs/schemas/community-card.v1.json format)
├─ app/                      Vite + React + TS + three/R3F, the same stack and versions as playground-app
│  ├─ src/worlds/            one folder per world: sanctuary/, seven-worlds/<world-id>/, black-mountain/, future-earth/
│  ├─ src/game/              World Portal screen, World Regeneration Game, guided game
│  ├─ src/builder/           Build Future Earth, Lemuria's world-builder layouts
│  ├─ src/avatar-pack/       Lemurian outfits, linen bodies, jewellery (they sit on Playground's base avatar)
│  ├─ src/theme/             Lemuria's colours, fonts, temple style
│  ├─ src/plugs/             playground-auth.ts, community-card.ts, missions.ts (the only links to Playground)
│  └─ src/shared/            any generic code copied from playground-app, each file headed "copied from playground-app@<sha>"
├─ assets/
│  ├─ source/<kit-or-world>/ .blend and raw source files (LFS)
│  ├─ export/<kit-or-world>/ .glb and textures the app loads (LFS)
│  └─ LICENSES.md            the source and licence of every asset (fal, Meshy, stock, original)
└─ docs/
   ├─ STATUS.md  BLOCKERS.md  MOVE-LOG.md
   └─ design/                game design, world specs, Sanctuary kit, Black Mountain phases
```

**Where things come from** (paths on `archive/lemuria-worlds`):
| From `playground-app` | To `lemuria-worlds` |
|---|---|
| Lemuria worlds in `src/components/spatial/` (Sanctuary, seven worlds, Future Earth, Black Mountain, world walk, world gallery) | `app/src/worlds/<world>/` |
| World data in `src/lib/playground/` and `src/data/` (seven-worlds, sanctuary, black-mountain, future-earth) | `app/src/worlds/<world>/data/` |
| `src/pages/WorldPortal.tsx`, guided game, game screen overlays | `app/src/game/` |
| `/build-future-earth`, Lemuria world-builder layouts | `app/src/builder/` |
| `public/worlds/**`, `public/assets/lemuria/**` | `assets/export/**` |
| `public/assets/avatars/lemuria/**`, Lemurian accessories | `app/src/avatar-pack/` and `assets/export/avatars/` |
| `scripts/seven-worlds-*` and sanctuary or asset scripts | `app/scripts/` |
| `docs/world-builder/`, `docs/world-regeneration-game/` (no evidence dumps) | `docs/design/` |
| Lemuria colours, temple style | `app/src/theme/` |

**Then:**
1. Make `app/` build and run on its own (`npm run build`, `npx tsc --noEmit`, tests) and load at least the Sanctuary and one of the seven worlds. Put screenshots in the PR.
2. Write `community/lemuria.card.json`:
   - status: concept;
   - website and onboarding URL: `https://lemuria.life`;
   - Black Mountain marked as a proposal.
3. Write `docs/MOVE-LOG.md`: every moved path, old location → new location.
4. Merge to `lemuria-worlds` main through one PR. **Don't set up hosting:** Paul decides first whether it's public or deployed from Mark's Vercel. Note that in BLOCKERS.md.
5. **The same day, back in `playground-app`:** delete `archive/lemuria-worlds` (its contents now live in lemuria-worlds). Confirm `main` has no Lemuria routes, worlds or assets left: `git grep -i lemuria -- src public` shows only the Lemuria node's seed row and the demo data label.
6. Write in `lemuria-worlds/HANDOFF.md`: "Move done at <sha>. Mark's Claude owns this repo from here; Blender work starts with the Sanctuary kit." From then on you don't edit lemuria-worlds again.

## Step 3 — Make Playground neutral and make the door work
Do `CONSOLIDATION-BRIEF.md` Step 2 exactly:
1. A neutral Playground look.
2. A realistic Earth globe with glowing nodes from the `nodes` table.
3. Tap a node → card → **Visit and join** opens the community's website and onboarding (Lemuria → lemuria.life), with one clearly labelled demo node.
4. Write `docs/design/community-plugs.md` (sign in with Playground, community card, missions and contribution) and build Playground's side.
5. Live login (Supabase Auth URLs, invite-only).
6. One full flow on the live database, with screenshots.

## How you work
- **One worktree and one branch per task.** Merge to `main` when green, delete the branch the same day.
- **At most one open PR per repo.** Never stack PRs or base a PR on another PR.
- **Merge your own PRs** in `playground-app` (and once in `lemuria-worlds` for the move) when the checks are green. If `main` breaks, fixing or reverting it comes first.
- **No reports to Paul or Mark.**
  - Progress goes in `docs/STATUS.md`.
  - Only things a person must do go in `docs/BLOCKERS.md`, with the exact click path.
  - Notes to the other lane go in `HANDOFF.md`.
- **Vercel:** deploys only from `main`. Never work around the commit-author block; note it in BLOCKERS.md.

## Guardrails (absolute)
1. **No secrets** in code, PRs, chat or `VITE_` variables.
2. **No real money:** devnet only, flags off, no automatic XP → token conversion.
3. **Live database:** forward-only migrations after CI, never reset or replay; RLS everywhere; no self-review.
4. **lemuria-life:** nothing merged or opened for merge before 12 December; never touch its sale, checkout, treasury or database.
5. **Truth in the UI:** demo says "Demo"; nothing is "live" or "verified" unless the database says so.
6. **Respect:** no real Indigenous ceremonies or nations, no private-land missions without written permission, no real person's likeness without consent.
7. **Assets:** original or properly licensed only, each listed in `LICENSES.md`. No new paid services without Paul's yes.

**Start with Step 1 now.**
