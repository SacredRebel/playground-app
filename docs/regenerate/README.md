# From play to real regeneration (`/regenerate`)

How Playground connects virtual exploration to real-world regeneration without fabricating impact, rewards or land permissions.

## The pipeline

| Step | Where the truth comes from | What the app may claim |
|---|---|---|
| 1. Learn virtually | Local learning activity on this device | "Learning done on this device". Not evidence. |
| 2. Prepare safely | Five self-reported checks and a site choice | A downloadable preparation packet labelled `self_reported_preparation_only` |
| 3. Steward activation | Mission status from the canonical adapter | Draft missions cannot be accepted. All 200 are drafts today. |
| 4. Accept | `adapter.acceptMission` (published missions only) | — |
| 5. Work and private evidence | `adapter.submitEvidence` from My missions | — |
| 6. Independent review | Steward decision in the server workflow | — |
| 7. Verified | Instance state `verified` from the server | XP from the verified ledger only; never tokens |

`pipeline()` in `src/lib/playground/regenerative-bridge.ts` derives the step. A server instance state always wins over local state, and nothing on the client can produce `verified`.

## Seven worlds, seven domains

| World | Domain | Learning activity | Real missions (catalog drafts) |
|---|---|---|---|
| Living Gardens | Interactive gardening | Restore the living garden | soil-01, soil-07, soil-08, soil-03, soil-19 |
| Water Sanctuary | Water stewardship | Protect the watershed | water-01, water-08, water-07, water-11, water-19 |
| House of Wisdom | Learning | Unlock the House of Wisdom | education-01, -07, -03, -11, -04 |
| Community Circle | Cooperative community work | Organize the regeneration circle | community-04, -01, -09, -02, -06 |
| Lemurian Sanctuary | Community design | **Lay out a walkable community** (new) | land-09, land-15, community-19, land-20 |
| Black Mountain Ranch | Ecological restoration | **Plan an ecological restoration** (new) | biodiversity-01, -07, -03, -15, -06 |
| Future Earth | Architectural construction | **Design a regenerative building** (new) | land-10, land-13, land-12, energy-01, energy-05 |

Every mission reference is checked against `docs/missions/mission-seed.v3.json` by the tests.

## Land permission

`src/lib/playground/land-permissions.ts` is the only place on-site access is decided. Black Mountain Ranch is `not_granted` with no document reference, so on-site preparation packets for it are refused. Unknown sites are never allowed. Changing an entry to `granted` requires a stored, reviewed written permission.

## Black Mountain Ranch conceptual twin

`src/lib/playground/bmr-twin.ts` joins the masterplan programme (`src/data/bmr-masterplan.v1.json`), the procedural world, the World Builder `black-mountain` template and the mission catalog. It shows the three phase gates, eight zones and their missions, marks which missions can be done remotely or on a member's own permitted site, and lists the source data the twin still needs (terrain, existing assets, constraints). It is labelled throughout as not surveyed, not georeferenced and not acquired.

## Collaborative community design

- **Three-way merge** (`layout-merge.ts`): when a collaborator saved a newer shared revision, `SharedWorldWorkspace` now opens the latest revision and merges your unsaved edits by piece id instead of asking you to export and start over. Real conflicts keep the collaborator's saved version and are reported; nothing is saved until you press save again.
- **Regenerative design review** (`community-systems.ts`, shown in World Builder): six transparent rules of thumb (food within walking distance, gardens near water, learning space, central gathering place, path clearance, homes per garden) and the real catalog missions each piece type would need.

## Not done

- No new database tables or migrations. Learning progress is local; preparation packets are downloads.
- The three new learning activities run on `/regenerate`; they are not yet placed as 3D stations inside the Black Mountain Ranch and Future Earth worlds.
- The merge flow is unit-tested; it has not been exercised against a live shared world with two signed-in users.
