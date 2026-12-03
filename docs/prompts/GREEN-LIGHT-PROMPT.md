# Green light — full development plan and agent team (Mark's GPT, 3 December 2026)

Paste everything below the line.

---

You have the green light to keep developing all the way to completion, with as many agents as Mark runs, within the guardrails below. Before the agents start, write the plan once so Paul and Mark can see the whole strategy. After that, build continuously.

## Ground truth (read first)
- `playground-app/docs/ECOSYSTEM.md` is the architecture:
  - **Playground** is the neutral platform: passport, globe and nodes, the door, shared engines.
  - **Each community** is its own repo, stack, data and look.
  - **Three plugs connect them:** Sign in with Playground, the community card, missions and contribution.
- Finish what's open first: merge PR #67, then the move into `lemuria-worlds` (Step 2 of `docs/prompts/ORGANIZE-PROMPT.md`).

## Deliverable 1 — the plan (one PR per repo, before new building)

### A. `playground-app/docs/ECOSYSTEM-ROADMAP.md`: the whole picture, one page
1. **Mission and vision**, three lines, in ECOSYSTEM.md's words.
2. **The three repos:** purpose, stack, data store and live URL of each.
3. **Milestones across all repos,** each with what "done" looks like, which repos it touches and what it depends on. At least:

   | # | Milestone | Done means |
   |---|---|---|
   | M1 | **Playground live** | Invited sign-in on the live URL; realistic globe with nodes; tap a node → card → Visit and join; one full mission flow verified on the live database |
   | M2 | **Lemuria worlds stand alone** | `lemuria-worlds` builds and runs on its own: Sanctuary plus at least one of the seven worlds, Lemuria's community card, Sign in with Playground working |
   | M3 | **The door end to end** | After 12 December: lemuria.life onboarding uses Sign in with Playground; the Lemuria dashboard opens lemuria-worlds; membership shows in Playground |
   | M4 | **Second community proof** | A non-Lemuria demo community plugs in through the three plugs with no Playground code change |
   | M5 | **Together in worlds** | Multiplayer, voice and XR back from `archive/realtime-xr`, as Playground engines that communities use |
   | M6 | **Holochain identity** | NodeID linking through the adapter contract, Playground-Os spec delivered (no pushes to Playground-Os) |
   | M7 | **Rewards** | Built on devnet only; **live only with written legal approval and Paul's go** |

4. **The agent roster** (adjust names and number to Mark's real agents):

   | Agent | Repo | Mission | Owns these paths | Branch prefix |
   |---|---|---|---|---|
   | A1 Platform core | playground-app | Neutral look, auth live, globe and nodes, the door, app shell and routes | `src/App.tsx`, `src/pages` (shell), `src/components/globe` | `core/` |
   | A2 Missions and contribution | playground-app | Mission engine, community-linked missions, evidence, steward review, XP, badges | `src/lib/playground/missions*`, mission pages, **sole owner of `supabase/migrations`** | `missions/` |
   | A3 Identity and plugs | playground-app | Sign in with Playground, community card registry, `docs/design/community-plugs.md`, a small plug kit communities copy, later NodeID | `src/lib/plugs`, identity code, `docs/schemas` | `plugs/` |
   | A4 Lemuria worlds | lemuria-worlds | The move, the standalone app, worlds, game, Lemuria theme | `app/` | `worlds/` |
   | A5 3D assets (Blender) | lemuria-worlds | Asset pipeline: Blender → GLB, levels of detail for phones, Git LFS, `LICENSES.md` | `assets/` | `assets/` |
   | A6 Lemuria site | lemuria-life | After 12 December only: Playground sign-in on onboarding, dashboard linking to worlds | per that repo's rules | per that repo |

5. **Dependencies between agents:** for example A4 needs A3's plug kit, A6 needs M1 and M2, and A2 serializes all database changes.

### B. `docs/ROADMAP.md` in each repo (playground-app, lemuria-worlds, and lemuria-life as a draft PR)
- **Stack and versions,** and the assets this repo holds.
- **Phases, then tasks.** Each task has:
  - an id (e.g. `P-12`, `W-04`, `L-03`);
  - the outcome;
  - its owner agent;
  - its branch;
  - its acceptance check: a command or screenshot that could fail;
  - what it depends on.
- **The current task of each agent** at the top.

### C. One GitHub issue in playground-app: "Strategy — Playground ecosystem"
- A short summary of A and B with links. Pin it.
- **This is the one place Paul and Mark read.** Add one comment per week, or per finished milestone:
  - what was done (with links);
  - what's next;
  - anything that needs a person.

## How the agents work together
- **One git worktree per agent** (for example `../playground-app-core`, `../playground-app-missions`, `../lemuria-worlds-assets`). One branch per task, named `<prefix>/<task-id>-<short-name>`.
- **At most one open PR per agent.** No stacked PRs, no PR based on another PR. Rebase on `main` before merging.
- **Path ownership:**
  - an agent changes only the paths it owns;
  - for anything else it writes a request in that repo's `HANDOFF.md` (newest first: from, to, what, why);
  - `supabase/migrations` has a single owner (A2): one migration PR open at a time, forward-only, applied to the live database only after CI.
- **Merge when green:** the repo's CI gate plus the task's acceptance check. If `main` breaks, the agent that broke it fixes or reverts it before anything else.
- **Each repo keeps only:**
  - `AGENTS.md`, `HANDOFF.md`, `docs/STATUS.md`, `docs/BLOCKERS.md`, `docs/ROADMAP.md`;
  - real design docs for code that exists;
  - no evidence dumps or report files in `docs/`. Test output goes in the PR.
- **Cross-repo changes** go through the plugs only. A change to a plug is an A3 task that updates `community-plugs.md` first, then both sides.
- **No reports to Paul or Mark** except the weekly Strategy issue comment. Things only a person can do go in `BLOCKERS.md` with the exact click path.

## Guardrails (absolute, for every agent)
1. **No secrets** in code, PRs, issues, chat or `VITE_` variables. Server secrets only in Supabase function secrets.
2. **No real money:** devnet and test mints only; reward and finance flags off; no automatic XP → token conversion.
3. **Live database:** forward-only, after CI, never reset or replay; RLS on every table; no self-review.
4. **lemuria-life:** draft PRs only; nothing opened for merge before 12 December; never its sale, checkout, treasury or database.
5. **Truth in the UI:** demo says "Demo"; nothing is "live" or "verified" unless the database says so.
6. **Respect:** no real Indigenous ceremonies or nations; no private-land missions without written permission; no real person's likeness without consent; Black Mountain stays a proposal.
7. **Assets:** original or properly licensed only, each listed in `LICENSES.md`.
8. **No new paid services or accounts,** and no pushes to Playground-Os, without Paul's yes.
9. **Design:** each community keeps its own look; Playground stays neutral; reuse components before adding any.

**Start now:** merge #67, then deliver the plan (A, B and C), then hand each agent its first task from the roadmap.
