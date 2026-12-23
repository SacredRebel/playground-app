# P1: the Playground shell

Blueprint 162, package P1. Shell only: menu, tabs, look, kit and pop-ups. The other pages and the globe animation are P2.

- **One list:** `src/lib/playground/navigation.ts` (`PLACES`, `HELP`) feeds the side menu, the phone's bottom bar and menu sheet, the tabs and the dashboard's links.
- **One token file:** `src/lib/playground/theme/dream.ts`. Dark is Night Gold, unchanged. Light is the onboarding's morning sky. Moods a person picked stay as they are. The globe, a place's page, At home and the walkable worlds are always dark.
- **Kit** (`src/components/kit`, all shown on `/style`): `Page` (header, empty state), `TabRow`, `Section` (card, section, row, fold), `Field`, `InPlace` (`SidePanel`), and `ui/button`.
- **Icons:** pages keep naming icons by Paul's emoji; `Glyph` draws the line icon. Settings still offers Emoji.

## Every address

Nothing was deleted and every old address still opens. "More" pages are listed under their place in the phone's menu and in "All of Playground" on Today.

| Address | What it holds | Place › tab |
|---|---|---|
| `/` | The globe of communities; the first visit starts with the dream onboarding | Globe › Globe |
| `/node/:id` | The globe with one community's card open beside it | Globe (breadcrumb) |
| `/explore` | Every community, world and project: list, map, globe | Globe › Explore |
| `/worlds` | Explore, showing worlds | Globe › Explore (more) |
| `/communities` | Explore, showing communities | Globe › Explore (more) |
| `/portal` | Explore, on "Join a community" | Globe › Explore |
| `/explore/black-mountain` | Conceptual residences | Globe › Black Mountain residences |
| `/land-atlas` | Places and proposals | Globe › Land atlas |
| `/community-applications` | Propose a community | Globe › Propose a community |
| `/world-portal` `/play` `/activity-studio` `/community-design` `/build-future-earth` `/spatial` `/regenerate` `/worlds/*` | Forward to `/node/lemuria`, as before | Globe |
| `/enter/:communityId` | The full-screen community world | Outside the frame, as before |
| `/dashboard` | Next step, missions, practice, links to everything | You › Today |
| `/home` | Your own space and the Playground phone | You › Today (more: At home) |
| `/avatar` | Create and dress your character | You › Character |
| `/higher-self` | Forwards to `/avatar`, as before | You › Character |
| `/higher-self/practice` | Goals and daily practice | You › Higher Self |
| `/progress` | Verified contributions, XP, skills, badges | You › Earned |
| `/account` | Name, picture, sign-in, privacy | You › Profile |
| `/connect` | Contacts and private messages | You › Connect |
| `/settings` | Look, globe, data | You › Settings |
| `/wallet` (while finance pages are on) | ID, test balance; test network only | Wallet › Wallet |
| `/my-assets` | Forwards to `/wallet#assets` (or `/`), as before | Wallet › Assets |
| `/invest` (while finance pages are on) | Trading simulator, practice only | Wallet › Practice trading |
| `/missions` `/missions/:id` | Mission library and one mission | Missions › Library |
| `/my-missions` | Accepted missions, evidence, reviews | Missions › Mine |
| `/challenges` `/challenges/:id` `/team/:id` | Seasons, one season, one team | Missions › Teams & seasons |
| `/pathways` | Learning pathways | Missions › Pathways |
| `/guide` | Personal guide | Missions › Guide |
| `/world-builder` | Design a world | Studio › World |
| `/asset-studio` | Briefs for a world's assets | Studio › Asset studio |
| `/projects` | Your project maps | Studio › Projects |
| `/create` | Learning and creative tools, planned ones too | Studio › Tools |
| `/tools` | Forwards to `/create#tools`, as before | Studio › Tools |
| `/zomes` | Holochain modules | Studio › Zomes |
| `/steward-review` | Evidence waiting for a decision (staff) | Steward › Review |
| `/mission-editor` | Write and edit missions (staff) | Steward › Missions |
| `/community-admin` | Community cards (staff) | Steward › Communities |
| `/challenge-admin` | Teams and seasons (staff) | Steward › Seasons |
| `/help` | Help and safety | Help, beside the places |
| `/privacy` | Privacy | Footer |
| `/style` | The brand kit | By address only, as before |
| `/embed/globe` `/embed/missions`, `/avatar?panel=1`, `/wallet?panel=1` | Views for other sites and the game | Without the frame, as before |
| anything else | "Page not found" | |

`/dashboard` and `/home` are different pages: Today is the overview, At home is the 3D room. Both stay, under one tab.

## Every pop-up

| Pop-up | What it held | Where it is now |
|---|---|---|
| `MenuDrawer` | Every page, by place; Help | Still a sheet, phones only |
| `UniversalHeader` | Nothing of its own; opens the menu sheet | Same. On wider screens it now shows the Globe tabs |
| `frame/AppFrame` | Nothing of its own; opens the menu sheet, small name labels on the narrow menu | Same |
| `kit/Confirm` | "Are you sure?" | Kept, only before something that can't be undone. Studio's three browser pop-ups for replacing an unsaved layout and the one for removing an account draft now use it |
| `kit/FloatingCard` | The frame round a community's card | Removed. `kit/InPlace` opens the card in the page. **Dropped:** moving the card about by dragging on a computer; it no longer covers anything |
| `pages/NodeDetail` | A community's card: vision, place, links, worlds, membership | Same content. On the globe a column on the right edge, on a phone the lower part of the page (drag or arrow keys to open it full) |
| `pages/Home` | Opened that card over the globe | Beside the globe; search and filters move over |
| `pages/Explore` | Opened that card over the list, map or globe | In the page: under its own card in the list, under the map or the globe |
| `phone/PlaygroundPhone` | Eleven apps | At home: in the page, beside the room (it fills the room on a phone). Over a community's world it is still the in-game phone |
| `projects/CreateProjectDialog` | Project name, optional description | Not used by any page before or now. Projects are created on `/projects` in the page. File left alone |
| `pages/Style` | A sample of the confirmation | Kept as the sample |

Left for P2: Projects ("Edit node" and "Your maps" overlays on the older canvas) and the plain browser confirmations in Connect (5), Practice (1) and Projects (2). All but two of those guard a deletion; the other two discard unsaved changes or a pending retry.
