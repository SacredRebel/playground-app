# Playground: every page, where it goes, and whether its old address works

Repository `SacredRebel/playground-app`, lane P. Written by Claude Duet, 23 December 2026, from the routes on `main` (`76d0451`).

**Today: 35 screens** (a screen is one page component; Explore, Missions and Seasons each serve several addresses).
**Lane P branches add no page.** P1 to P8 only moved, folded and shortened what was on each page.
**Proposed: 21 screens**, if the moves marked "Proposed" below go ahead. None of them is done yet; each keeps its old address working by opening the right spot (a tab, a panel or a sheet).

| Page today | Address | Where it goes | Old address works |
|---|---|---|---|
| Globe | `/` | Stays: the front door | Yes |
| Community card | `/node/:id` | Stays: the card over the globe | Yes |
| Explore | `/explore`, `/worlds`, `/communities`, `/portal` | Stays: cards, map and globe in one switch (P3) | Yes, all four |
| Land atlas | `/land-atlas` | Proposed: a "places and proposals" layer in Explore's map view | Will open Explore, map view |
| Propose a community | `/community-applications` | Proposed: a sheet from Explore ("Propose a community") | Will open Explore with the sheet open |
| Enter a world | `/enter/:communityId` | Proposed: the Join tab of the community card | Will open `/node/:id#join` |
| Black Mountain residences | `/explore/black-mountain` | Proposed: places on lane M's one Black Mountain map; waits on lane M | Will open the map at those homes |
| Today | `/dashboard` | Stays: the You overview (P2) | Yes |
| My room | `/home` | Stays: your own 3D space | Yes |
| Character | `/avatar` | Stays | Yes; `/higher-self` already forwards here |
| Goals and practice | `/higher-self/practice` | Stays (P6) | Yes |
| Earned | `/progress` | Stays (P6) | Yes |
| Profile | `/account` | Stays (P6) | Yes |
| Privacy | `/privacy` | Proposed: the privacy rows on Profile | Will open `/account#privacy` |
| Messages | `/connect` | Proposed: a row on Profile until messages open, then a tab again | Will open `/account#connect` |
| Settings | `/settings` | Stays | Yes |
| Wallet | `/wallet` | Stays (P4) | Yes; `/my-assets` already forwards here |
| Practice trading | `/invest` | Stays (P4), test network only | Yes |
| Missions library | `/missions`, `/missions/:id` | Stays (P5) | Yes |
| My missions | `/my-missions` | Proposed: the "Mine" view of Missions | Will open `/missions?view=mine` |
| Learning pathways | `/pathways` | Proposed: the three-stop path panel at the top of Missions (P5 built it) | Will open Missions with the path open |
| Personal guide | `/guide` | Proposed: an "Ask" sheet from Missions and Help | Will open Help with the sheet open |
| Teams and seasons | `/challenges` | Stays | Yes |
| Season or team | `/challenges/:id`, `/team/:id` | Stays: one screen | Yes, both |
| World builder | `/world-builder` | Stays (P7) | Yes |
| Asset briefs | `/asset-studio` | Proposed: an "Asset briefs" panel in World builder | Will open `/world-builder#assets` |
| Projects | `/projects` | Stays; open PR #117 is changing it, so lane P leaves it alone | Yes |
| Tools | `/create` | Stays (P7) | Yes; `/tools` already forwards here |
| Zomes | `/zomes` | Proposed: a "Holochain modules" panel in Tools | Will open `/create#zomes` |
| Help | `/help` | Stays | Yes |
| Steward review | `/steward-review` | Proposed: one Steward screen with four panels (staff only) | Will open `/steward-review` on Review |
| Mission editor | `/mission-editor` | Proposed: the Missions panel of Steward | Will open Steward on Missions |
| Community cards | `/community-admin` | Proposed: the Communities panel of Steward | Will open Steward on Communities |
| Seasons admin | `/challenge-admin` | Proposed: the Seasons panel of Steward | Will open Steward on Seasons |
| Style | `/style` | Stays: the kit's own sheet, not in any menu | Yes |

Old Lemuria addresses (`/world-portal`, `/play`, `/activity-studio`, `/community-design`, `/build-future-earth`, `/spatial`, `/regenerate`, `/worlds/*`) already forward to `/node/lemuria`. Any other address shows the Not found page with a way home.

Open for Paul: should the proposed moves go ahead as a lane P follow-up (one branch, `duet/P9-fewer-pages`), and should Black Mountain residences wait for lane M's map?
