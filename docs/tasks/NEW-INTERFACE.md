# Handoff: the new interface, from here into `main`

23 December 2026, late evening, by the architect, for Claude Duet. **Read this first. Where an older file says something else about the interface, the order or `main`, this one counts.** Everything else in the older files stays as it is.

Paul's words today: "I don't want him to create anything or design anything that is still based on the old UI and UX interface of Lemuria Worlds." And: "All this needs to go into the main interface. It should be all easy to connect and put together."

## In short

1. Your `duet/release` branches look nearly finished. Finish the checks and land them on `main`.
2. **From now on nothing is designed, polished or added in the old interface.** Not a button, not a panel, not a page.
3. Then build the new interface on top, in small steps, each one landing on `main`.
4. At the end the new one replaces the old one completely, and the old one is removed.

What to read: [game-menu/README.md](game-menu/README.md) (how it looks, with a picture of every page), then [G-game-menu.md](G-game-menu.md) (what each part does and why). The preview was clicked through completely, 99 checks, no errors.

## If you are in the middle of something

- **Working on land, light, models, speed, portals, tests:** carry on. Nothing changes.
- **Working on a panel, a button, a page or its look:** make sure it works, then stop. Do not polish it. Its content and its functions move into the new interface; its look does not.
- **Something needs a new control now:** build the function, and reach it for the moment through the existing panel, without new design. Write it into the table below.

## Landing on `main`

Paul wants this on `main`, so you may push there, in `black-mountain-spatial` and `lemuria-worlds`, under these conditions:

1. All tests are green on exactly the commit you push, and the visit from start to end (FINISH.md, "Check the whole") was done on it. Tests that already fail on `main` are named in the report.
2. `git fetch`, merge the current `main` into your branch, test again, then a normal push. Never force. If `main` moved, start this point again.
3. Before the push, set a tag on the old `main`: `before-<step>`, for example `before-G2`. That is the way back.
4. One repository at a time, **Worlds before the map**, because the map's portals lead into Worlds.
5. **A push to `main` in Worlds is live within minutes.** Open https://worlds.lemuria.life afterwards and walk through it. If it is broken: undo it with a new commit (`git revert`), then look for the reason.
6. The map does not publish itself. The architect publishes it after your push and checks both.
7. Write one line per landing into `docs/tasks/done/LANDED.md`: date, repository, commit, tag, what is new, what was not checked.

Not on `main` without a separate yes from Paul: database changes, payments, tokens, wallets, multiplayer being switched on, anything that names the private partner. `lemuria-life` and `playground-app` stay as they were: branches, and the architect publishes.

## The order

**Step 0. Land the release.** `duet/release` in Worlds, then in the map, as it is. No restyling first.

**G0. The base.** One small menu, written without a framework, so that the map (plain modules) and Worlds (React) use the same files:

- Home: `twin/menu/` in the map repository: `menu.css`, `menu.mjs`, `icons.mjs`, `geometry.mjs`. Start from [style.css](game-menu/style.css) and [menu.js](game-menu/menu.js); take them over, do not draw them again.
- Worlds gets an exact copy in `app/src/menu/`. A test in each repository compares the files' fingerprints with a list, so the two can never drift apart.
- The menu knows nothing about the game. Each game hands it an adapter: what there is (`places`, `ways`, `layers`, `quests`, `people`, `finds`, `looks`, `moves`, `worlds`, `settings`, `goal`) and what can be done (`goTo`, `route`, `setLayer`, `follow`, `wear`, `play`, `enter`, `set`, `camera`). If an adapter lacks something, that row does not appear. No example data in the game.
- The person, the portals and the land are the live scene. The signs may be HTML pinned to points in the scene; that is lighter than new 3D objects and stays sharp.

**While it is being built it sits behind `?menu=new`.** So every step can land on `main` without visitors seeing a half-finished menu. Old and new never show at the same time.

| Step | What | Ready when |
|---|---|---|
| G1 | walking (goal, compass, arrival, View, Rest, Menu), the start, the Circle | you can enter, walk and rest with nothing of the old interface on screen |
| G2 | Map with all four parts, Settings with keys that can be changed | every map row of the table below has moved |
| G3 | Journey, Character, Worlds, the portal opening | quests, people, finds and looks come from the real data |
| G4 | the same menu inside all worlds | every Worlds row of the table has moved |
| G5 | **the change-over:** the new menu is what everyone sees, the old interface is deleted, `?menu=new` disappears | see "Done means" |

G1 to G3 on the map first, then in Worlds. Look at your own screen beside the picture in `game-menu/screens/` after each step. If they differ, fix it before you go on.

## The old interface, piece by piece

These are the parts in your `duet/release`. Each function moves; the old piece is deleted in G5. Add what is missing.

**Map (`black-mountain-spatial`)**

| Old | New |
|---|---|
| `#bottom` (`m-walk`, `m-fly`, `d-places`, `d-layers`, `d-tools`), `#ow-btn` | gone. Tab opens the menu; walking and flying are camera views; the rest are its parts |
| `#right` with Places: `plc-q`, `kinds`, `plc-district`, `col`, `goto`, `plc-more` | Map, Places |
| `#ow` (Explore) and `#ow-map` | search and status: Places. "Travel by", route and steps: Travel. Its small map is not needed, the land is the map |
| `#ow-hud`, `#ow-compass` | goal and compass while walking |
| `#pcard` | the card on the golden line |
| Layers: `photo`, `view-model`, `view-map`, `light` | Map, Layers; light also in Settings |
| `t-ins`, `t-met`, `t-not`, `t-dat`, `t-ask`, `m-note`, `shot` | Map, Study |
| `#scen` (Today, Vision) and "Proposals only" | one switch at the end of the second row; "Proposals only" a row in Layers |
| `portal-cards` | Worlds |
| `m-guide`, `quest` (buildings found) | Journey: Places found, with the guided walk as its first row |
| `#notice`, `aboutBtn`, `b-about` | shown once on the first visit; then the line at the bottom left, and Study |
| `study-ui`, `jumpb`, `sprintb`, `dashb`, `camb`, `prompt`, `here`, `floor`, `mini`, `m-sound` | walking parts and Settings |
| `twin/explore.html` | stays as the accessible list, in the new colours |

**Worlds (`lemuria-worlds`)**

| Old | New |
|---|---|
| `dash-bar` in `WorldPortal.tsx`, `BAR` and `YOU` in `dashboard/places.ts`, `dashboard.css`, `game-screen.css` | the five parts |
| `WorldPortalHub` (Home) | the start screen |
| Map: Land, Worlds, Places (`MapPanel`, `PlacesPanel`, `Shelf`) | Map, Places; Worlds |
| Missions, challenges, journey (`MissionsPage`, `JourneyPanel`, `Journal`) | Journey |
| Community, communities, members (`WorldSocialPanel`, `LivePanel`, `LiveHud`) | Journey, Neighbours: groups "In the story" and "Here now" |
| Steward, onboarding | Settings, Account, only for people with that role |
| Learn: academy, activities, regenerate | Journey, one more entry in the second row: **Learn**, between Places found and Done |
| Build: create, builder, Future Earth builder | Worlds, one more arch at the end: **Build your own**. The builder keeps its tools and gets the new look |
| You: avatar; wallet; settings, account; AR and VR; about | Character; a link to Playground; Settings; Settings, Comfort; Map, Study |
| `StartGame`, `PlaygroundPanel`, `SpatialPilotPanel`, `WorldPanel`, `RegenerationStations` | their functions to the part they belong to, no own panels |
| Living Earth: `TalePanels`, `tale.css`, `cinema.css`, `pad-menu.ts` | talking and lessons from the new parts; quests in Journey |
| Sanctuary: Journey, Community Circle, Village guide, Controls and comfort, arrow pad | as in the table of G-game-menu.md |
| Skysea's and Seven Worlds' own buttons | the same walking parts as everywhere |

**Old addresses keep working.** `/worlds/skysea`, `/community`, `/builder`, `/portal/you` and all others open the right part of the new menu.

## Not yours to change

- `worlds/W2-one-control` belongs to another agent (`KitPlay.tsx`, `LivingEarth.tsx`, `toast.ts`, `game-screen.css` in part). It is not on `main` yet. In Worlds, show the keys in Settings without letting them be changed until it is there; the map can have changeable keys now. Leave the old rules of `game-screen.css` alone until G5.
- The content of Mark's quests, talks, lessons, looks and models. It gets a new place, not new words.
- Playground keeps its own calm Apple style. Do not carry this look over.

## Done means

- No old panel, bar, drawer or button is left, in the code or on the screen, and the table above is ticked off row by row in `docs/tasks/done/G-game-menu.md`, with nothing missing.
- Every row was opened at 1366 and 375 px, with mouse and with keyboard only, and with touch. A controller if you can simulate one; if not, say so.
- Your pictures lie beside those in `game-menu/screens/`, same names.
- The menu opens in under 0.2 s. First view and drawing time are not slower than before (numbers in the report).
- All tests pass on `main`.

If something here does not fit the code, choose the way that keeps the new look and loses no function, write one sentence about it in the report, and carry on. Do not wait.
