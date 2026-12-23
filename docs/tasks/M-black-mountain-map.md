# Lane M: the Black Mountain map becomes Lemuria's land

Repository: `SacredRebel/black-mountain-spatial`, the page `twin/index.html` and the modules beside it. Read [START-HERE.md](START-HERE.md) first, then `docs/twin.md`, `docs/play-kit.md` and `docs/l63-worlds-transition.md`.

**Why:** the land is beautiful, but the screen looks like a survey tool: 30 controls and 428 words over it on a computer. It should feel like opening a game map, with the survey tools one tap away.

**Keep:** the engine, the terrain, the aerial photo, every layer, every tool, all data, the text-based explorer, and the view that no longer turns when you enter or leave a building (`858c05a`).

---

## M1. A clean game screen
**Do:**
- First view: the land, the place name, the chip "Proposal", and four things: **Walk**, **Places**, **Layers**, **Time**. Everything else is one tap behind them.
- **Places** holds "Go to", Places and Guided walk, as cards with pictures and a search field.
- **Layers** holds Layers and the choice of photo or model. **Time** holds Today and the three phases, and the light.
- **Tools** (small, in the corner) holds Inspect, Scenario, Notes, Data, Guide, Add a note and Save picture.
- The sentences about permits, survey and concept stay. They become one chip that opens the full text, plus the notice the first time a person opens the page. No word is removed.
- Lemuria's look: the tokens in `lemuria-worlds/app/src/theme/tokens.css`.
**Known faults to fix here:** the overview picture covers buttons at 820 px; on a phone the phase row and the bottom row run off the screen and the photo credit covers the last button.
**Done when:** at most 8 controls in the first view, nothing overlaps at 375, 820 and 1366 px, and every old function is found again in the content list.

## M2. Portals to the worlds
The plan is rule F in the interface blueprint: portals stand on the land, one per world, in one design with each world's own colour. You see the arch, walk in, a short fade, and you are there.
**Do:**
- One data file, `twin/data/portals.v1.json`: id, name, spot, heading, address, colour, status, one line of text.
- One portal model, light enough for a phone, built with what is here. No download.
- The way in and out uses `twin/worlds-transition.mjs`, which exists. When the map runs inside Lemuria Worlds, it asks the game to open the world, so the menu stays. When it is opened alone, it follows the link in the same tab.
- Walking back brings you out of the same portal, facing the way you were going.
- First portals: Living Earth, Sanctuary, Seven Worlds, Skysea, Village, Residences, Future Earth, Masterworks. A world whose page does not open gets a sleeping portal labelled Concept.
- Portals are game positions, not planned buildings. Keep them off the program and parcel data.
**Needs from lane W:** the receiving side. Write down the exact message you send, so W4 can build on it.

## M3. Mark's new assets on the land
**First, look at what is new** and list it. On 23 December these were not on `main`:

| Branch | What it holds | Note |
|---|---|---|
| `l66/arch-signature-master` | Signature Estate 1.1.0: near, phone and collision models, revised doors and wardrobe | joins cleanly |
| `l67/architectural-engine` | Crescent Weaving House and the design studio | one conflict, in `twin/data/creations.json`; the building is still **in review**, so it may not appear as approved |
| `codex/l63-08-production` | Blender production scripts and checks | tools, nothing visible |

Do not merge these into `main`. Prepare them on your branch, keeping Mark's commits.
**Then:**
- 23 models are in the repository. The ten Masterworks have a near and a far model each. Check that each one shows the far model from above and the near model close up, stands on the ground, and has its Walk inside link.
- 13 civic, farm and lake buildings showed as plain blocks at the last check. Count again. For each block, find a finished model in this repository or in `lemuria-worlds` (`assets/`, the Sacred Collection). Use it if it exists. If not, write the name on a list for Mark. Do not invent a building.
- Signature Estate has no agreed place on the map. Do not choose one. Prepare it and leave the place to Paul and Mark.
**Done when:** a table lists every building with its near model, far model, triangles, file size, status and link, and the first view is not slower than before.

## M4. A walk worth taking
- Trees, ground and water close to the walker: look at them at eye level, not only from above. Nothing floats or sinks.
- Sounds, light and visitor figures: check what exists (`walk-sound.mjs`, `daylight.mjs`, `visitor-person.mjs`) before adding anything.
- A small discovery game from real data: find the places, collect them on the map, and see how many are left. Kept on the device, with no XP and no reward promised.
- Open items in `docs/play-kit.md`: a screen for changing keys, and a crouch button for phones.
**Leave alone:** walking speed, camera and key numbers in `twin/play/tuning.mjs`. They will be shared with Lemuria Worlds.

## M5. The whole visit
Load time, frame time, memory and data use before and after, on built-in graphics and at phone size. The first picture of the land should appear within three seconds on this PC. Then a full visit in a real browser: open, find a place, fly there, walk in, walk out, take a portal, come back.
