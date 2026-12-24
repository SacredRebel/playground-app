# Lane W: Lemuria Worlds, menus that feel like a game

Repository: `SacredRebel/lemuria-worlds`, the app in `app/`. Read [START-HERE.md](START-HERE.md) first, then `AGENTS.md`, `HANDOFF.md` and `docs/W1-CONTENT-TABLE.md`.

**Another agent works in this repository** on `worlds/W2-one-control` (movement, camera and keys in all eight worlds). Use your own clone or folder, and do not touch:
- anything that moves the player, the camera, keys, sticks or gamepad;
- `KitPlay.tsx`, `app/src/game/useShellGamepad.ts`, and any file that branch changes. Check with `git diff --name-only origin/main...origin/worlds/W2-one-control`.

If a task needs one of those files, write down what you need and go on.

**Already there, use it:** `app/src/theme/kit.tsx`, `kit.css`, `tokens.css`, and the menu in `app/src/game/dashboard/`.

**Watch the publish:** a push to `main` here goes live by itself. So push to `main` only a finished, tested step, as described in [NEW-INTERFACE.md](NEW-INTERFACE.md).

---

## W1. No more "This page is on Playground"
**Why:** Missions is one of six buttons in the bottom bar, and it opens an empty panel with one link. My missions, Wallet, Settings, Today and Progress do the same. That is the biggest hole in the game.
**Files:** `app/src/App.tsx` (`OnPlayground`), `app/src/game/dashboard/` (`pages.tsx`, `places.ts`, `useMissions.ts`), `app/src/game/PlaygroundPanel.tsx`.
**Do:**
- Missions inside the game: the missions that can be read today, today's focus, and the missions of the world you are in. `useMissions.ts` and `field-missions.ts` already read some of this. Reuse them.
- My missions, Progress, Wallet and Settings: a real panel in Lemuria's look with what the game can read, and one button for the full page. Playground has panel views (`/avatar?panel=1`, `/wallet?panel=1`, `/embed/missions`); check whether they can be shown inside the panel before building anything new.
- Playground stays the one place where accounts, missions and progress are kept. Do not copy that data or its rules.
- An address that really does not exist gets a friendly "Not found" with a way home, not the Playground text.
**Done when:** every bottom-bar button and every row in "You" opens something useful without leaving the game.

## W2. Nine building pages become one collection
**Why:** Buildings are spread over nine pages (buildings, residences, village, estates, resort, drawn, sacred, masterworks, library). Paul: "not a different page and that every asset is on a different page".
**Do:**
- One collection, **Places**, in the Map part of the menu. It uses the same names, districts, pictures and filters as the map's own Places panel (lane M, task M2). Agree on one data file; `assets/structures.v1.json` already lists every building.
- **Walk in** opens the building full screen. **On the map** flies to it on the land.
- The nine old addresses, with `?building=`, `?residence=`, `?estate=` and `?space=`, keep working and open the right building in the collection.
- The rest of the long pages get the same treatment:

| Page | Phone screens now | Words now | Goal |
|---|---|---|---|
| `/worlds/drawn` | 12.4 | 1,017 | 2 |
| `/builder` | 7.8 | 823 | 2 |
| `/worlds/resort` | 7.7 | 801 | 2 |
| `/regenerate` | 5.9 | 673 | 2 |
| `/worlds/library` | 5.1 | 520 | 2 |
| `/worlds/estates` | 4.7 | 556 | 2 |
| `/worlds/masterworks` | 4.7 | 347 | 2 |

- Large picture cards you swipe or filter, name and one line. Facts, size and sources open in place.
- The same yellow notice appears on several of these pages. Show it once as a chip with its full text one tap away.
- Regenerate becomes a path of stops. World Builder shows the world first and the templates as picture cards.
- Every building, link and fact stays. List them first.
- **Masterworks** (Mark's ten places, live since 23 December; code in `app/src/worlds/masterworks/`):
  - The overview becomes a filter in the collection: ten picture cards with name, one line and **Walk in**.
  - Inside a place (`?space=<slug>`), the 3D view fills the screen. Now it sits in a frame under a title, and the bottom bar cuts it off. Name, guided tour, sun, sound and VR become small controls over the scene. The description, plan and section open in place.
  - The label "Concept, not permitted, not built" stays visible.
  - Keep Mark's models, texts, sound, tour and walking exactly as they are. Only the page around them changes. The ten addresses the map links to must keep working.

## W3. Rewards you can feel
- A field journal: worlds visited, places found, buildings walked, animals met. Pieces exist (`journey-marks.ts`, `usePlaceDiscovery.ts`, `concept-journey.ts`, the Explorer journal on `/worlds`). Bring them into one page under You.
- A small, calm moment when something new is found: a card slides in, a soft sound, and it is gone. Never over the controls.
- Everything stays on the device, unless Playground already saves it. No XP, token or real-world claim.

## W4. The other side of the portals
Start this when lane M has finished M3.
- Receive the message from the map, check who sends it, close the menu, fade, and open the world or the building at its arrival spot.
- The way back returns to the same portal.
- One loading moment for all worlds: the world's picture, its name, real progress, and no frozen or empty screen.

## W5. Every button once
Open every panel in every world at 375, 820 and 1366 px. Press every button. List anything dead, covered, cut off or slow, fix what is yours, and list what belongs to `worlds/W2-one-control` or to Mark.
