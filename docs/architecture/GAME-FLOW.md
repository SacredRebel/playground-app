# Playground: the game flow (G1 draft, 8 December 2026)

**Status: draft for Paul and Mark to review. Nobody builds against it until Paul approves it.**

It extends `docs/architecture/PLAYGROUND-GAME.md` (approved 4 December), which says what the game is. This file says how the player moves through it: every step from first run to a mission at Black Mountain Ranch and back, the hand-over between apps at each step, and the small contracts each hand-over uses. Where the two disagree, PLAYGROUND-GAME.md wins. `docs/ECOSYSTEM.md` still decides who owns what.

Nothing here changes a guardrail. Black Mountain Ranch is a proposal: not acquired, not surveyed, not entitled. Money and tokens stay on devnet until legal review and Paul's go. AGENTS.md rule 7 holds everywhere: no mission sends a person onto private land.

## 1. Why this file exists

The pieces of the game already work on their own. A player can make a character, find Lemuria on the globe, step through `/enter/lemuria` into Lemuria Worlds and walk its seven worlds. The Black Mountain twin is live with real ground.

The ride breaks where one app hands over to the next. There are six seams:

| | Seam | What the player feels today |
|---|---|---|
| A | Worlds to the Black Mountain map | The twin opens in a new tab, without the Playground bar and without the character. |
| B | One login | Only the guest card travels; shared login is designed but not live. |
| C | Missions without places | A mission cannot point at a spot, so nothing can say "go here". |
| D | Community card v1 | No onboarding URL, coordinates, node type, worlds or maps, so each app hard-codes its links. |
| E | Two character copies | Worlds keeps its own `avatar-pack` beside this repo's `src/character`, with no pinned package. |
| F | Two wallets | Playground holds devnet rewards; LEMU lives in lemuria.life drafts. |

This file closes A, C and D on paper and fixes the order for B, E and F.

## 2. The ride, step by step

| Step | Where | What the player sees | What is handed over | Today |
|---|---|---|---|---|
| R1 First run | Playground `/`, `/avatar`, `/higher-self` | Welcome, account or guest, the character studio, Higher Self goals | — | Live; one studio (C-01) still to finish |
| R2 Home | Playground `/home`, the phone | Today: practice, open missions, communities, wallet summary | — | Home live; walkable home space (C-02) not built |
| R3 Globe | Playground `/` | Nodes, clusters, arcs; the globe stops while touched | — | Live; floating card in #120 |
| R4 Community card | Floating over the globe | Name, stage label, Join, Enter, Missions, Map, Website | Card v2 (section 5) | Card v1 only |
| R5 Enter | Playground `/enter/lemuria` | Worlds full screen, Playground bar on top | Character card in the fragment; `world-input.v1` | Live |
| R6 Walk a world | Inside the frame: Worlds `/portal`, `/sanctuary`, `/worlds/*` | The Sanctuary, the seven worlds, the journey | — (Worlds' own routes) | Live |
| R7 The Black Mountain map | Inside the same frame: the twin | Real ground, territories, phases, the player's colour | `navigate.v1` from the world; place and character in the fragment | **New tab today (seam A)** |
| R8 Take a mission | Phone or a board in a world | The mission, where it is, "Show me" | Mission with a place (section 6) | Missions live; no places (seam C) |
| R9 Do and log it | The map or world, then Projects | The place opened and focused; the log, notes and virtual evidence | Place ref | Projects backend live (B-10); screens in #116/#117 |
| R10 Review and reward | Steward review, then Dashboard, Projects, Wallet | Verified, XP, rank, badges | Verified contribution event | Live (XP); LEMU rewards off by flag |
| R11 Leave | Phone, then the globe | The globe again, the next community | — | Live (phone exits the frame) |
| R12 Open your own | Playground `/create` | A community, a property or a world, published as a card | Card v2 | Backend B-12, B-14; no kit yet |

## 3. One frame, one bar

Playground owns the frame. Every surface a player walks in (a community's world or its spatial map) opens inside `/enter/:communityId`, full screen, with the Playground bar on top: Home · Phone · Wallet · Missions.

1. **A surface never draws its own account, wallet or login UI.** It may show its own map, HUD and story.
2. **The phone pauses the surface.** Opening the phone sends `world-input.v1` `paused: true`; closing it resumes. This works today between Playground and Worlds; the twin adopts the same protocol.
3. **Back always means the previous surface.** Playground keeps the stack (globe → card → world → map). The browser Back button and the bar's Back do the same thing.
4. **Only addresses written in this repository load in the frame.** That is the rule `worldFor()` already follows: a database row or a card can ask, but `src/lib/playground/worlds.ts` decides. Card v2 says what a community wants framed; this allow-list says what is.
5. **Community websites stay outside.** The Website button on the card opens the community's own site in a new tab, as today. Only walkable surfaces open in the frame.
6. **The same rules as every page:** works at 390 px, nothing scrolls sideways, focus visible, light on a machine without a graphics card, and a plain empty or error state (with a way back) when a surface does not load.

The twin is a plain HTML and three.js page with no frame-blocking headers, so it can be framed as it is.

## 4. Moving between surfaces

| From | To | How |
|---|---|---|
| Globe | Card | In Playground |
| Card | World | Playground opens `/enter/:communityId` with the character card in the fragment (exists) |
| Card | Map | Playground opens `/enter/:communityId/map/:mapId` the same way, with an optional place (new) |
| World ↔ Map | either way | The surface asks the host with `navigate.v1`; the host checks its allow-list and swaps the frame (new) |
| Any surface | Phone | `world-input.v1` pause (exists) |
| Phone | Globe | Leaves the frame (exists) |
| Mission | A place | "Show me" opens the surface that owns the place, focused on it (new) |

### `playground.navigate.v1` (new, surface to host)

A surface asks; Playground decides. It carries no identity and no account data, only where to go.

```ts
type NavigateRequest = {
  protocol: 'playground.navigate.v1';
  kind: 'go';
  session: string;            // the world-input session of this visit
  seq: number;
  target: { surface: 'world' | 'map' | 'globe' | 'mission';
            community: string;   // card id, e.g. 'lemuria'
            id?: string;         // world or map id from card v2
            place?: PlaceRef };  // section 6
};
type NavigateAck = { protocol: 'playground.navigate.v1'; kind: 'ack' | 'refused'; session: string; seq: number };
```

The host accepts a request only from the framed window, from its exact origin, for a target the allow-list knows. Anything else gets `refused`, and nothing moves. A surface that is opened outside Playground (its public link) keeps its normal links, so it still works on its own.

### What a surface receives

The URL fragment, which never reaches a server. Readable keys, read with `URLSearchParams`: the format the twin already reads (black-mountain-spatial #10).

- `#character=<base64url card v1>` (exists). The only encoded value.
- `&from=<door>` (new): who sent the player, for the surface's Back link: `playground`, `worlds` or `lemuria`.
- One place key (new, optional), named after the place's kind: `&zone=D`, `&parcel=<APN>`, `&bench=<id>`, `&building=<id>` or `&spot=<id>`. The address already says which community and surface; the key and its value are the rest of the `PlaceRef` (section 6).
- A surface's own keys pass through untouched, such as the twin's `&quest=water` and `&view=siting`.

Example: `…/twin/#character=<card>&from=playground&zone=D`. Opened from its public link, the same twin reads `#from=playground&zone=D`.

## 5. Community card v2

Card v2 adds to `docs/schemas/community-card.v1.json`. Every v1 card stays valid. Most of these fields already exist informally in `src/data/communities.ts` (`node_type`, `parent`, `lat`, `lng`, `worldsUrl`, `mapUrl`, `officialUrl`); v2 makes them one contract that every door reads.

| Field | What | Rule |
|---|---|---|
| `v` | `2` | required in v2 |
| `node_type` | `network` · `property` · `online` · `project` · `person` | as the globe uses today |
| `parent` | parent card id | e.g. Black Mountain Ranch → `lemuria` |
| `location` | `{lat, lng, precision: 'exact' \| 'area' \| 'region', source}` | private homes never `exact`; source must be a public record or the community's own word |
| `entry.website` | the community's site | https |
| `entry.onboarding` | where joining starts | https; the person signs in there with Playground |
| `entry.worlds[]` | `{id, name, url}` walkable worlds | framed only if the allow-list also has them |
| `entry.maps[]` | `{id, name, url}` spatial maps | same rule |
| `places_url` | the community's place list (section 6) | https, JSON |
| `stage` | the honest one-line label | e.g. "proposal, not acquired" |

The draft schema files follow in G2 (Mark GPT), with fixtures for a network (Lemuria), a property (Black Mountain Ranch) and an online community.

## 6. Places

A place is somewhere a player can be sent inside a surface: a territory or building on the Black Mountain map, a spot in a world.

```ts
type PlaceRef = {
  v: 1;
  community: string;                 // 'lemuria'
  surface: 'map' | 'world';
  surfaceId: string;                 // 'black-mountain' or 'sanctuary'
  kind: 'zone' | 'parcel' | 'bench' | 'building' | 'spot';  // zones = the twin's territories A–R
  id: string;                        // 'D', an APN, a bench id, a spot id
};
```

- **In a URL a place is its kind and id**, such as `zone=D` (section 4). The structured form travels only in `navigate.v1` and in missions.
- **Each surface publishes its own places** as one JSON list (`places_url` on the card): id, kind, name, and where the camera goes. The twin already has the ids: zones (territories) A–R, the 63 APNs, benches and buildings. Worlds lists its spots.
- **Places are virtual.** They point into a surface, never at a real-world position someone should travel to. AGENTS.md rule 7 stands: no mission sends a person onto Black Mountain Ranch or any private land.
- **Gated places stay gated.** Territory G has no place and no mission; `zone=G` opens its gated note and flies nowhere, as the twin does in #10.
- **Unknown places fail softly.** If a surface does not know a place, it opens at its usual start and says the place is not available.

## 7. Missions on the land

The mission adapter (`docs/missions/adapter-contract.v1.ts`) gains one optional field: `MissionDetail.place?: PlaceRef`. Nothing else changes: states, review, XP and the verified contribution event stay as they are.

1. A mission with a place shows where it is and a **Show me** button.
2. Show me opens the surface focused on the place (section 4).
3. The work is virtual: inspect, compare, plan, or walk the 3D ground. Evidence is what the surface can prove, such as a saved view or a plan note, never a photo from the property.
4. Submit, review and reward follow B-10 and phase 5 unchanged.

The Black Mountain siting study (a separate session on `black-mountain-spatial`) supplies the territories and benches that become the first places and quest zones.

## 8. Rewards and the wallet

- XP is the reward that works today. It cannot be cashed in and never turns into tokens by itself.
- LEMU rewards stay off by flag in production until written legal approval and Paul's go.
- One wallet view, reading Playground's devnet rewards and LEMU (devnet) side by side, comes after 12 December and the legal review, as W-01.

## 9. One contract, four languages

Every hand-over above gets one JSON Schema file in `docs/schemas/`. Each language reads that file, and CI checks the same fixtures against it everywhere.

| Contract | Exists as | Producer | Consumers | Languages |
|---|---|---|---|---|
| `character-card.v1` | TypeScript in `src/character/card.ts` and Worlds `plugs/character-entry.ts` | Playground | Worlds, the twin | TS now; JSON Schema next |
| `world-input.v1` | TypeScript on both sides | Playground | Worlds, the twin | TS |
| `navigate.v1` | new | Worlds, the twin | Playground | TS |
| `place-ref.v1` | new | each surface's place list | missions, Playground, surfaces | TS, Python (the twin's generator writes the list), Rust later |
| `community-card.v2` | new, extends v1 | each community | Playground, the globe, the registry | JSON Schema, SQL (registry rows), Rust (the `nodes` zome) |
| mission adapter v1 + `place` | TypeScript `adapter-contract.v1.ts` | Playground backend | screens, Worlds boards | TS, SQL, Rust (`quests-domain`) |

That keeps the move to Holochain a change of storage behind `HolochainAdapter`, not a change of game. Playground-Os already has `nodes` and `projects` zomes in Rust. They map onto card v2 and Projects once these schemas exist.

## 10. Who builds what in G2

| Who | Task |
|---|---|
| Mark GPT (this repo's backend) | Card v2 and place-ref schema files with fixtures; registry rows carry v2 fields; `MissionDetail.place` additive in the adapter and its SQL; tests |
| Paul's side (this repo's screens) | The floating card reads v2 (Enter, Map, Missions, Website); `/enter/:communityId/map/:mapId`; the host side of `navigate.v1` and the Back stack; Show me |
| Mark Claude (lemuria-worlds) | The Black Mountain panel sends `navigate.v1` when framed (keeps its link when not); reads `place`; consumes the character kit as a pinned package (seam E) |
| Black Mountain lane (black-mountain-spatial) | The twin reads `#character` (the player's colour on the walker first) and `#place` (focus a territory or building), answers `world-input.v1`, sends `navigate.v1` back, publishes its places list |

Each task is its own PR with exact-head CI, screenshots at 390 px and desktop, and a HANDOFF entry.

## 11. G2 is done when

1. From the globe: tap Lemuria → Enter → walk to the Black Mountain world → "Walk the real-ground map" opens the twin **in the same frame**, with the Playground bar, in the player's colour.
2. The phone opens over the twin and pauses it; closing it resumes.
3. Back returns to the Black Mountain world, then to the globe.
4. A mission with `place: lemuria/map/black-mountain/zone/D` shows Show me, which opens the twin focused on zone D (`#…&from=playground&zone=D`).
5. A request for an unknown target or from a wrong origin is refused, and nothing moves.
6. The twin and Worlds still work on their own public links.
7. No identity, email or token appears in any URL; the fragment holds only the character card, where the player came from and the place.
8. Screenshots at 390 px and desktop of every step, in the PRs.

## 12. Open for Paul

1. Approve this flow, or mark what to change.
2. The domain for shared login (seam B). Until then, guests and the device card.
3. The player in the twin: the colour marker first (light), or the full character later (needs the kit in plain three.js).
4. The order after G2: missions on the land (G3), then the wallet (G4, after legal), then the "open your community" kit (G5).
