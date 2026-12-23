# Lane M: one map. Black Mountain Ranch is the Lemuria headquarters map

Repository: `SacredRebel/black-mountain-spatial`, the page `twin/index.html` and the modules beside it. Read [START-HERE.md](START-HERE.md) first, then `docs/twin.md`, `docs/play-kit.md` and `docs/l63-worlds-transition.md`.

**This lane comes first.** In Paul's words: "The maps need to be unified. The Black Mountain Ranch map, that is the original Lemuria headquarters map." "Today we see what's today, and then the vision you see everything that is new build and what we plan on doing, and all Mark's assets on the map placed really nice, clean, super nicely organized." "I hate seeing so many pages."

## The rule

There is **one land** and **one map**. It has **one switch: Today | Vision**.

- **Today:** what is recorded on the land now. Nothing planned.
- **Vision:** everything planned, with every building Mark made, standing in its district.
- A building is a **place on the map**, never a page of its own. You see it, tap it, a small card opens in place, and **Walk in** takes you through the door.
- Every other map, list and building page leads into this one. Old addresses keep working and open the same place.

## What the architect already built

Branch `map/one-map`. If it is not on `main` yet, start from that branch.

- The switch Today | Vision replaces the four phase buttons. The phases live on under **Numbers**. The map opens on Vision.
- 107 real buildings stand on the map: the ten Masterworks, the ten founding homes, the village, pods, cabins, sound stages, farm, healing and garden buildings, the lodge, the wellness buildings, the twelve civic, farm and lake buildings, the Octave Hearth House and the Oak Sanctuary.
- Each one has a **Walk inside** button. On foot, "enter" opens its real rooms in Lemuria Worlds.
- `docs/master-plan/one-map/place_worlds.py` places them again from the Worlds models. Use it; do not place by hand.
- 42 sites are still plain blocks, because no model exists. The list is at the end of this file.

**Keep:** the engine, the terrain, the aerial photo, every layer, every tool, all data, the text-based explorer, and the view that no longer turns when you enter or leave a building.

---

## M1. A clean game screen
**Why:** 30 controls and 428 words cover the land. It looks like a survey tool.
**Do:**
- First view: the land, the name, the chip "Proposal", the switch **Today | Vision**, and four things: **Walk**, **Places**, **Layers**, **Tools**.
- **Layers** holds the layers, photo or model, and the light. **Tools** holds Inspect, Numbers, Notes, Data, Guide, Add a note and Save picture.
- The sentences about permits, survey and concept become the chip, with the full text one tap away, plus a notice the first time. No word is removed.
- Lemuria's look: the tokens in `lemuria-worlds/app/src/theme/tokens.css`.
**Known faults:** the overview picture covers buttons at 820 px; on a phone the bottom row runs off the screen and the photo credit covers the last button; on foot the position line covers buttons.
**Done when:** at most 8 controls in the first view, nothing overlaps at 375, 820 and 1366 px, and every old function is found again in the content list.

## M2. Places: one collection, organized by district
**Do:**
- One **Places** panel for everything on the land: a picture, the name, one line, the district. Filter by kind (homes, stays, wellness, sacred, civic, farm, nature) and by district. Search on top.
- Tap a place: the map flies there and a small card opens over the land: picture, name, one line, **Walk in**, and "More" for facts, plan, drawings and permits. The card replaces the long inspector for visitors; the inspector stays under Tools.
- On the land, each district shows its name from far away, and each building its name when you come near. No label covers another one.
- In Today, planned places do not appear anywhere: not on the land, not in the list, not in the search.
- Pictures come from the real models. Take them once, small, and store them.
**Done when:** every one of the 107 buildings can be found, reached and entered in at most three taps.

## M3. Walk in without leaving
**Do:**
- **Walk in** plays one short moment: you move to the door, a soft fade with the building's name, and you stand inside. Leaving brings you back to the same door, facing out.
- It uses `twin/worlds-transition.mjs`, which exists. Inside Lemuria Worlds the map asks the game to open the building, so the menu stays. Opened alone, it follows the link in the same tab. Write down the exact message, so lane W can receive it (W4).
- Portals to the other worlds follow the same rule: Living Earth, Sanctuary, Seven Worlds, Skysea, Future Earth. One arch design, one data file `twin/data/portals.v1.json`, each world's own colour. A world that does not open yet sleeps and says Concept. Portals are game positions, not planned buildings.

## M4. Make it beautiful up close
- **The founding homes and drawn buildings look plain up close.** Give them the material quality of the Masterworks: wood, clay, stone and glass textures that are already in the repositories, window frames, soft edges, planting at the walls. The shape, size, rooms and doors stay exactly as drawn.
- Doors that stand above the ground get steps or a ramp, so nobody faces a blank plinth. Example: the Gathering Hall.
- Paths join the buildings of one district. Trees and grass keep off walls and doors. Nothing floats or sinks. Look at eye level, not only from above.
- Overlaps: check every district from the air and on foot, and list any two that touch or block each other. Do not move a site yourself; write the proposal down.
- A small discovery game from real data: places found and places left, kept on the device. No XP and no reward promised.
**Leave alone:** walking speed, camera and key numbers in `twin/play/tuning.mjs`.

## M5. All maps lead here
Make the list first, then join them one by one.

| Today | Becomes |
|---|---|
| Worlds: Map button, `/portal/map` | this map, full size, with the game menu around it |
| Worlds: `/worlds/black-mountain`, `/portal/land` | the same map, opened at the right place |
| Worlds: nine building pages | the Places collection of this map (lane W, task W2) |
| Worlds: Living Earth's own land | the walking view of the same land; the same buildings on the same spots |
| lemuria.life: Black Mountain page and its map picture | one picture and one button into this map |
| Playground: globe and Communities | the globe zooms in and opens this map |
| Map repo: text explorer, design studio | stay, as tools behind this map |

Text and data on those pages move into place cards or into "More". Nothing is dropped, and every old address still opens the right place. Work only in this repository; give lanes W, L and P the exact links.

## M6. The whole visit
Load time, frame time, memory and data before and after, on built-in graphics and at phone size. Measured on 23 December on Paul's PC: 32 frames a second from the air, 60 on foot. Neither may drop. First picture of the land within three seconds. Then a full visit in a real browser: open, Today, Vision, find a place, walk in, walk out, take a portal, come back.

---

## Waiting for Mark or Paul: do not place these yourself

- **Signature Estate** (branch `l66/arch-signature-master`): finished, but it has no agreed place.
- **Crescent Weaving House** (branch `l67/creations-output`): still in review.
- **26 finished models in Lemuria Worlds have no agreed place on this map** (Signature Estate is one of them):
  - Estates (9): Signature Estate, Aqua Sanctuary, Golden Solar Estate, Regenerative Garden Estate, Sacred Geometry Estate, Crystal Light Residence, Earth Sanctuary, Forest Sanctuary, Mountain Panorama.
  - Resort (8): Arrival House, Garden Suites, Retreat Villa, International Healing Center, Water Court, Meadow Yoga Pavilion, Still Water Pavilion, Orchard Table.
  - Drawn buildings (9): packing shed, shared farmworker house, energy enclosure, arrival visitor building, farm stand, trailhead restroom, hay barn, stable, trail station.

## The 42 places that still need a model

Each has its drawings in `docs/master-plan/l63/concepts/` and a site on the map. They need a 3D model from Mark. Do not invent one.

- **Sacred residences (11):** Pentagram Court House, Ring House, Vesica House, Sun Wheel House, Sunflower Pavilions, Honeycomb Court House, Golden Spiral House, Pentagonal Tower House, Spiral Ramp Observatory House, Ad Quadratum House, Isometric Hex House
- **Estates (8):** Three Courts Estate, Golden Cloister Estate, Octagon Atrium Estate, Amphitheatre Estate, Canopy Estate, Terraced Hillside Estate, Windmill Court Estate, Quatrefoil Estate
- **Village homes (8):** Phyllotaxis Hamlet, Communal Longhouse, Cohousing Square, Tiny Home Circle, Rhombic Hex Cottage, Golden Row Homes, Multigenerational Courtyard House, Grow-Home
- **Sanctuaries (5):** Garden of Seven Rooms, Dawn Terrace, Grove Circle, Woodland Cells, Light Well Chamber
- **Wellness (2):** Sensory Garden Shelter, Spiral Rest Cabins
- **Farm (1):** Climate Dome Nursery
- **Landscape pavilions (7):** Vesica Garden Shelter, Arroyo Bridge Pavilion, Spiral Overlook, Star Deck, Rain Gathering Shelter, Ridge Viewpoint, Oak Grove Pergola

The map also repeats simple boxes for things without a design yet: 64 small cluster homes, solar fields, water tanks, four accessory homes, four farmworker homes, partner halls and chalets.
