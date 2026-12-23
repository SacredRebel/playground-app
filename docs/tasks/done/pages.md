# Playground: every page, where it goes, and whether its old address works

Repository `SacredRebel/playground-app`, lane P. Written by Claude Duet, 23 December 2026, from the routes on `main` (`76d0451`).

**Today: 35 screens** (a screen is one page component; Explore, Missions and Seasons each serve several addresses).
**Lane P branches add no page.** P1 to P8 only moved, folded and shortened what was on each page.
**After `duet/P9-fewer-pages`: 23 screens.** Twelve pages became panels inside another page, and each old address opens its panel. Two moves wait: Black Mountain residences waits on lane M's one map, and Enter a world stays a screen of its own because it is the walk-in world itself, not a page.

| Page today | Address | Where it goes | Old address works |
|---|---|---|---|
| Globe | `/` | Stays: the front door | Yes |
| Community card | `/node/:id` | Stays: the card over the globe | Yes |
| Explore | `/explore`, `/worlds`, `/communities`, `/portal` | Stays: cards, map and globe in one switch (P3) | Yes, all four |
| Land atlas | `/land-atlas` | Moved (P9): the "Places and proposals" panel in Explore | Yes: opens `/explore#land-atlas` |
| Propose a community | `/community-applications` | Moved (P9): the "Propose a community" panel in Explore | Yes: opens `/explore#propose` |
| Enter a world | `/enter/:communityId` | Stays: it is the walk-in world, reached from the community card's Join tab | Yes |
| Black Mountain residences | `/explore/black-mountain` | Waits on lane M: becomes places on the one Black Mountain map | Yes, for now unchanged |
| Today | `/dashboard` | Stays: the You overview (P2) | Yes |
| My room | `/home` | Stays: your own 3D space | Yes |
| Character | `/avatar` | Stays | Yes; `/higher-self` already forwards here |
| Goals and practice | `/higher-self/practice` | Stays (P6) | Yes |
| Earned | `/progress` | Stays (P6) | Yes |
| Profile | `/account` | Stays (P6) | Yes |
| Privacy | `/privacy` | Moved (P9): the "Privacy and terms" panel on Profile, open to signed-out visitors too | Yes: opens `/account#privacy` |
| Messages | `/connect` | Moved (P9): the "Messages" panel on Profile, until messages open | Yes: opens `/account#connect` |
| Settings | `/settings` | Stays | Yes |
| Wallet | `/wallet` | Stays (P4) | Yes; `/my-assets` already forwards here |
| Practice trading | `/invest` | Stays (P4), test network only | Yes |
| Missions library | `/missions`, `/missions/:id` | Stays (P5) | Yes |
| My missions | `/my-missions` | Moved (P9): the "My missions" panel at the top of Missions | Yes: opens `/missions#mine` |
| Learning pathways | `/pathways` | Moved (P9): the "Learning pathways" panel at the top of Missions | Yes: opens `/missions#pathways` |
| Personal guide | `/guide` | Moved (P9): the "Ask the guide" panel on Help | Yes: opens `/help#guide` |
| Teams and seasons | `/challenges` | Stays | Yes |
| Season or team | `/challenges/:id`, `/team/:id` | Stays: one screen | Yes, both |
| World builder | `/world-builder` | Stays (P7) | Yes |
| Asset briefs | `/asset-studio` | Moved (P9): the "Asset briefs" panel in World builder | Yes: opens `/world-builder#assets` |
| Projects | `/projects` | Stays; open PR #117 is changing it, so lane P leaves it alone | Yes |
| Tools | `/create` | Stays (P7) | Yes; `/tools` already forwards here |
| Zomes | `/zomes` | Moved (P9): the "Holochain modules" panel in Tools | Yes: opens `/create#zomes` |
| Help | `/help` | Stays | Yes |
| Steward review | `/steward-review` | Stays: the one Steward screen (staff only), with the three below as panels | Yes |
| Mission editor | `/mission-editor` | Moved (P9): the "Mission editor" panel of Steward | Yes: opens `/steward-review#missions` |
| Community cards | `/community-admin` | Moved (P9): the "Community cards" panel of Steward | Yes: opens `/steward-review#communities` |
| Seasons admin | `/challenge-admin` | Moved (P9): the "Teams and seasons" panel of Steward | Yes: opens `/steward-review#seasons` |
| Style | `/style` | Stays: the kit's own sheet, not in any menu | Yes |

Old Lemuria addresses (`/world-portal`, `/play`, `/activity-studio`, `/community-design`, `/build-future-earth`, `/spatial`, `/regenerate`, `/worlds/*`) already forward to `/node/lemuria`. Any other address shows the Not found page with a way home.

Every moved page file is kept as it was; inside a panel it only drops its own title line. Every moved page is still in the menu under its old name, and opens its panel.
