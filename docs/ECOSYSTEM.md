# Ecosystem — Playground and its communities

Decided by Paul, 3 December 2026. Every agent reads this before working in any repo of the ecosystem. Where another doc disagrees, this one wins.

## The idea in one paragraph
**Playground is the doorway and the passport. Each community is its own world behind its own door.**

1. You create one Playground account: profile, wallet and avatar ID, and later a Holochain NodeID.
2. On the globe, a realistic Earth, glowing **nodes** show communities, people, projects or anything else.
3. You zoom in and tap a node to see its card.
4. You open the community's own website and onboarding, and sign in with your Playground account.
5. Once onboarded, you get that community's dashboard, its missions, and its AR, XR and VR worlds.
6. You can leave it, go to another node and onboard there the same way.

Every community has its own look, game, assets, data and repo.

## Who owns what

### 1. Playground: the platform (`SacredRebel/playground-app`; long-term backend `SacredRebel/Playground-Os` on Holochain)
It is neutral: it belongs to no community, has no community's branding, and has its own name and look.

- **Passport:**
  - account, profile and wallet (devnet until legal approval);
  - one base avatar that travels to every community;
  - the shared-identity contract, and NodeID later.
- **Globe:** realistic Earth, nodes of any type, zoom, a node card, a legend telling verified from concept from proposal.
- **Node registry:** every node is described by a community card (`docs/schemas/community-card.v1.json`). Playground stores the card; the community stores everything else.
- **The door:** tapping a node opens the community's website and onboarding URL from its card. The person signs in there with Playground. Playground records only the membership status (applied, member, steward), never the community's private data.
- **Shared engines that communities use:**
  - missions and proof of contribution, evidence, steward review, XP, ranks, badges, challenges;
  - the Connect / social layer across communities;
  - the multiplayer and voice engine;
  - the World Builder as a tool;
  - the land atlas as a generic map-data intake.
- **Owns these tables (Supabase now):** profiles, roles, the avatar base, missions and contribution, nodes, community_memberships, community_mission_links, community_applications, identity links, wallet links, reward QA (off).

### 2. A community: its own repo, stack, data and look
Lemuria is the first one. Each community owns:
- its website and onboarding;
- its dashboard;
- its missions (linked to Playground's mission engine by node);
- its game look, words and assets;
- its AR, XR and VR worlds;
- its own database for anything private to it.

### 3. The three plugs between Playground and a community
| Plug | What it is | Direction |
|---|---|---|
| **Sign in with Playground** | The community trusts the Playground account (Supabase Auth now, NodeID later). No tokens in URLs. | Community → Playground |
| **Community card** | Name, globe position, type, status (verified, concept or proposal), website and onboarding URLs, look. | Community → Playground |
| **Missions and contribution** | The community's missions run on Playground's engine; verified contributions show on the person's Playground profile. | Both ways |

Anything not crossing one of these three plugs stays inside its own repo.

## Lemuria
| Repo | What lives there |
|---|---|
| `SacredRebel/lemuria-life` (lemuria.life) | The story, the LEMU token sale, the newsletter, Lemuria's website and onboarding (what the globe opens), the Lemuria member dashboard and member/buyer login. **Nothing merged before the 12 December sale.** |
| `lemuria-worlds` (**to be created by Paul**) | Lemuria's 3D: the Lemurian Sanctuary, the seven Lemuria worlds, the World Portal game screen, the World Regeneration Game, Black Mountain worlds and phases (as a **proposal**), Future Earth and Build Future Earth, Lemuria's avatar outfits and jewellery, and the Blender source and GLB assets (in Git LFS). Opened from the Lemuria dashboard. |

## Where Mark's December work goes
| To **Playground** (keep in playground-app) | To **Lemuria** (move out to lemuria-worlds or lemuria-life) |
|---|---|
| Globe, nodes, communities list, land atlas | Lemurian Sanctuary (`/worlds/lemurian-sanctuary`) and its modular asset kit (fal and Blender) |
| Accounts, profile, settings, privacy, help | Seven Lemuria worlds, the world gallery, Lemuria AR |
| Wallet and Trading (devnet, demo labels) | World Portal (`/world-portal`) and its game screen overlays, the World Regeneration Game design, the guided game |
| Base Higher Self avatar engine: body, rig, motion, private GLB, portable presets | Lemurian accessories, linen bodies, jewellery, the Lemuria colours and temple style |
| Missions, my missions, mission editor, steward review, progress, challenges, teams | Black Mountain (`/worlds/black-mountain`), Future Earth, `/build-future-earth`, the seeded co-op projects (food garden, learning pavilion) |
| Community applications, admin and memberships (the onboarding framework) | Lemuria member dashboard and member login (lemuria-life, after 12 December) |
| Connect, and the multiplayer and voice engine (parked until the platform works live) | Lemuria world rooms and gatherings (use Playground's engine through the plugs) |
| World Builder and Asset Studio as tools any community can use | The 200 missions stay in Playground's engine; each gets linked to its owning community |

## How the agents work together
| Lane | Who | Repo | Branch prefix |
|---|---|---|---|
| Platform | Mark's GPT agent | `playground-app` | `platform/` |
| Lemuria worlds and Blender | Mark's Claude | `lemuria-worlds` | `worlds/` |
| Lemuria website | Paul's Claude (lemuria-life rules) | `lemuria-life` | as that repo says |

The working rules:
- **Stay in your lane.** Never edit another lane's repo. To ask something of another lane, write it in that repo's `HANDOFF.md` (newest first: what, why, by when).
- **Git worktrees:** one worktree per task. One branch per task, merged into `main` when its checks pass, then deleted the same day.
- **At most one open PR per lane.** No stacked PRs, no PRs based on other PRs.
- **Every repo keeps:**
  - `AGENTS.md` (rules), `docs/STATUS.md` (where it stands), `docs/BLOCKERS.md` (only things a person must do), `HANDOFF.md`;
  - nothing else as a status report, and no evidence dumps in `docs/`. Test output goes in the PR.
- **Large files:** `.blend`, `.glb`, textures and video go in Git LFS (`lemuria-worlds` only).
- **A community needs nothing from Playground's code,** only the three plugs. Playground needs nothing from a community's code, only its card.

## Hosting note (decision open for Paul)
On Vercel's free plan a private repo only deploys commits by the Vercel account owner. For the live sites to show Mark's work, a repo must either be public or be deployed from Mark's own Vercel account. Decide this per repo before `lemuria-worlds` is created.
