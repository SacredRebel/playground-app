# G. One game menu for the map and the worlds

23 December 2026, by the architect, for Claude Duet. **Paul has approved the design.** Starts after `duet/release` is finished and reported; it does not stop or change the current run. Work on your own branches (`duet/G-game-menu` in the map and in Worlds), do not push to `main` and do not publish.

The look and the behaviour are in [game-menu/game-menu-4.html](game-menu/game-menu-4.html) (download it, open it in a browser, use the mouse or Q, E, arrows, Enter, Esc; [game-menu/overview-4.jpg](game-menu/overview-4.jpg) shows the pages at a glance). Build that, in the real game. It uses fixed pictures; the game uses the live scene.

## The idea: the world is the menu

Opening the menu never leaves the land. The scene keeps being drawn and only the camera moves:

| Part | What the camera does | What is in it |
|---|---|---|
| The Circle (start, and "Rest" with R while walking) | stands in front of your character | six signs standing in the land around you: Continue and the five parts |
| Map | rises into the sky; the real map is the picture | Places, Travel, Layers, Study |
| Journey | stays, the land goes soft | Story, Neighbours, Playground missions, Places found, Done |
| Character | turns round to face you | Look, Movements, Companion |
| Worlds | the five portals side by side | Living Earth, Sanctuary, Seven Worlds, Skysea, Future Earth |
| Settings | stays; every change shows at once | Graphics, Camera, Controls, Sound, Comfort, Account |

**Spatial signs.** Paul's favourite reference is a base camp whose menu stands in the world. The signs of the Circle and the five portals stand on an arc, slightly turned, and swing round so that the chosen one faces you. They stand behind the character, not on top. On the map, a place's card rises out of the land on a golden line, with Go there, Ride, Go inside and Details. In the game these are real objects in the scene or are pinned to scene points, so they move correctly with the camera; the text stays sharp and reachable by keyboard and screen reader.

**Golden geometry, always with a meaning.** The flower of life behind the character; the seed of life with its seven circles for the story's seven notes, each lit when learned; the flower of life again, large and faint, behind the portals; a seed on the ground under a chosen place. Fine lines that draw themselves once, then turn very slowly. Never over text. "Golden lines" and "Less motion" in Settings switch them off.

**Pictures, not empty boxes.** Every sign and every portal is an arch with a real picture of what is behind it, and a round icon on its seam. A look is chosen by its face, not by a symbol.

**The person is the hero.** Sharp, full height, evening light from one side, a soft shadow and a golden ring under the feet; the land behind slightly out of focus. Choosing a look or a movement shows it at once on the person. In the preview the person is a series of pictures of the real model; in the game use the live model and its animations. The characters are first versions and will be replaced, so a look is one entry in a list, never built into the page. A private look appears only for the person it belongs to.

**Names on the map** are the game's own, on the true position of each place, and can be clicked. The large zone labels painted into the scene are hidden while the menu map is open. Two names never cover each other.

**Icons.** One family of fine line icons, drawn for this; the paths are in the preview. Do not mix in another set.

**One camera, five views, in every world:** Behind, Your eyes, From above, Around you, Free fly. The C key or the View button, and the same choice in Settings. A world does not get its own camera or its own arrow buttons.

While you walk, only this is on screen: compass, one goal, small round map, what you can do here, View, Rest, Menu. The place's name appears once when you arrive, then goes. No health, no weapons, no enemies.

## Every page and state in the preview

Build these too, not only the main pictures:

- **Map.** Places: a card with four ways to go. Travel: pick how you move, click a place name, see the line, the distance and the time, then Set off. Layers: the real layers of the map, each with one sentence and its source. Study: Inspect, Numbers, Notes, Data and sources, Guide, Save a picture.
- **Journey.** Story: all eight quests, later ones show what comes before them. Neighbours: the eight people of the story, standing there in person. Playground missions: how one works, then the link to Playground. Places found: finds per place, hidden ones stay hidden. Done: what was learned.
- **A quest ends** with its note lighting up in the seed of life. Short, once, closed with any main key.
- **Portals.** The ring opens, the world grows out of it, its name appears; in the game this covers the real loading time. Inside a world the same few things are on screen, with "Portal to Black Mountain" as the way home. Esc from the menu returns to the world you are in.
- **Settings.** Click a key, press the new one; a key already in use swaps; Esc cancels; "Back to standard" per page. Text size, contrast and less motion change the menu at once.
- **Companion.** Not built, and the page says so. Do not show a pet that does not exist.
- **First time on the land:** one line with the current keys (on a phone, the thumbs), then never again.

The progress, finds and travel times in the preview are examples. In the game they come from the saved game and the real route. The words of the quests, people and finds are the game's own from Living Earth.

## Where everything of today goes

| Today | New place |
|---|---|
| Places panel, Explore | Map: Places |
| Ride, drive, routes | Map: Travel |
| Layers, light | Map: Layers; time of day also in Settings |
| Inspect, Numbers, Notes, Data, Guide, Save picture | Map: Study |
| Today / Vision | one switch on the map part, always visible there |
| "About this map" and the proposal notice | first visit once, then the line at the bottom left and Map: Study |
| Guided walk, buildings found, tale quests, deeds, lessons | Journey |
| Character looks and movements | Character |
| Portal list, world cards, world chooser | Worlds |
| Menu drawer, settings, sound and quality buttons | Settings |
| The Sanctuary's own panels (Journey, Community Circle, Village guide, Controls and comfort, AR / VR, Links) | its tasks and orchard: Journey. Districts and "Guide me to": Map, Places and Travel. Wave and greeting: Character, Movements. Controls: Settings. AR / VR: Settings, Comfort. The arrow pad goes where the normal controls work. The village itself stays a world behind its portal |
| Seven Worlds and Future Earth, which open as text pages with a small 3D window | walking through the portal puts you into the place; the lists move to Map and Journey |
| Playground: missions | Journey shows them; they stay Playground's |
| Playground: profile, wallet, account | a link in Settings: Account. Nothing about money inside the game |

Before you build, complete this table from the code, so that no function is missing. Nothing is deleted; old addresses open the right part.

## Rules

0. **Build on, never restart.** This is polish on top of what exists. Do not redesign it from scratch; keep the design of the preview and make it better in the details.

1. One menu for the map and all worlds: the same parts, keys and look. One shared set of files, not two copies.
2. Our own look: deep green glass, gold, ivory, the serif for names, the gold brush mark with the diamond for what is chosen. The reference games give the structure, never their art, fonts or icons.
3. Keyboard, mouse, controller and touch all reach everything. Show the key of the device last used. On a phone the five parts are at the bottom.
4. Real settings only: a setting that changes nothing does not get a row. Controls can be changed and reset; a key used twice is offered as a swap. Kept on the device.
5. Mark's work stays: his quests, looks, travel and light get a better place, not a replacement.
6. The land is a proposal. That line and the Concept labels stay readable.
7. Playground keeps its calm Apple style. This is for Lemuria only.
8. Movement files of the worlds belong to `worlds/W2-one-control`. The controls screen reads and changes key bindings through one small shared list; agree on it before touching that code.
9. The menu opens in under 0.2 s, adds no download before the first view, and follows "less motion".

## Order

G1 what is on screen while walking, and the start. G2 the menu with Map and Settings. G3 Journey, Character, Worlds. G4 the same menu in the worlds; the old panels go when everything has its new place.

Also: the fly-around camera at the Retreat Lodge ends up inside a tree (press C three times). It must keep clear of leaves. "From above" should start closer to the character (about 15 m), so that you can still see who you are.

## Done means

Every row of the table opened and used on 1366 and 375 px, by keyboard only, controller and touch; pictures of each part beside the preview; times before and after; all tests.
