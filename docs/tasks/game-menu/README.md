# The new Lemuria interface: what it looks like and how it is made

Approved by Paul on 23 December 2026. This folder is the reference for **every** screen of the Black Mountain map and Lemuria Worlds. If something you see in the game looks different from this, the game is what changes.

## How to look at it

You do not need a browser to understand it. Read in this order:

1. [overview-4.jpg](overview-4.jpg): the pages at a glance.
2. `screens/`: every page and state as a picture, on a computer (`d-…`, 1600 x 900) and on a phone (`m-…`, 375 x 812). The table below says what each one is.
3. [style.css](style.css): the look. [menu.js](menu.js): behaviour, icons, golden geometry and all texts. Both are plain and readable.
4. Open [index.html](index.html) in a browser to feel the motion. No build and no server needed. Mouse, or Q, E, arrows, Enter, Esc, Tab, C, R.

| Picture | What it shows |
|---|---|
| `01-start` | first screen: you arrive in the vision world, the signs stand in the land |
| `02-circle` | "Rest" while walking: the same signs around your character |
| `03-hud`, `04-above` | walking; the list of camera views, seen from above |
| `05-places` | Map, Places: the card rises from the land |
| `06-travel`, `07-travel0` | Map, Travel: a place chosen; nothing chosen yet |
| `08-aerial` to `13-water` | Map, Layers: photo, model, study map, boundary, roads, water |
| `14-numbers` | Map, Study |
| `15-story`, `16-later` | Journey, Story: the current quest; a quest that comes later |
| `17-oriel`, `18-tamsin` | Journey, Neighbours |
| `19-missions`, `20-found`, `21-done` | Journey: Playground missions, Places found, Done |
| `22-look`, `23-pet` | Character: Look; Companion (planned, says so) |
| `24-w0` to `28-w4` | Worlds: the five portals |
| `29-gate` | a portal opening |
| `30-in2` to `33-in3` | arriving inside Skysea, Living Earth, Future Earth, Seven Worlds |
| `34-graphics`, `35-controls`, `36-comfort` | Settings; the last one with the largest text and strong contrast on |
| `37-won` | a quest ends: its note lights up |

## The look

| | Value | Use |
|---|---|---|
| Ink | `#f8f2e2` | text |
| Dim | `#c9d4c9` | second line of text |
| Gold | `#ecd08f` | icons, lines, what is active |
| Gold brush | `#efd592` to transparent | behind the chosen row; text on it `#112b27` |
| Deep | `#081c1a` | page ground |
| Glass | `rgba(8,29,27,.84)` | cards and buttons |
| Line | `rgba(236,208,143,.34)` | borders, 1 px |
| Names | Iowan Old Style, Palatino, serif, 600 | titles, places, people, the five parts |
| Text | Manrope, system sans, 500 | everything else, 16 px, never under 13 |
| Corners | 3 to 4 px | cards and buttons. No pills, no round cards |

`app/src/theme/tokens.css` in Worlds has almost the same colours but rounder corners (10 to 22 px) and other sizes. Change those tokens to the values here, so that old pages move over with them. The map's `--glass`, `--ink`, `--gold` in `twin/index.html` get the same values. One list of tokens for both.

## The parts everything is built from

Names are the class names in `style.css`.

- **`.t` top bar:** the five parts, a gold line, the diamond under the active one, Q and E at the ends. On a phone the same five sit at the bottom.
- **`.sub` second row:** small icon and word, a thin gold line under the active one. Never a third row.
- **`.row` list row:** icon in a hexagon or a face in a circle, name, one short line. Chosen: the gold brush.
- **`.frame` card:** glass, 1 px line, four small corner ornaments. On the map it stands on a golden line above the place.
- **`.btn`** and **`.btn.g`**: one gold button per screen, the rest glass.
- **`.sign`** and **`.door`**: arches with a real picture. Five or six, on an arc.
- **`.goal`, `.compass`, `.arrive`, `.tip`**: walking.
- **`.info`**: one reading panel, for Layers and Study.
- **`.opt`**: a setting: choice, slider or key.
- **Icons:** the object `I` in `menu.js`. One line weight (1.35). Need a new one? Draw it in the same way. No Lucide or emoji in the game interface.
- **Geometry:** `seed`, `flower`, `metatron`, `ring` in `menu.js`. Always behind, never over text, always with a meaning (see the task).

## Motion

- Camera and cards: 1.25 s, `cubic-bezier(.2,.8,.25,1)`. Rows and buttons: 0.15 to 0.5 s. Press: scale .97.
- Only `transform` and `opacity`. No blur on large areas, no animated shadows. This has to run on a computer without a graphics card.
- "Less motion", and the system setting for it, stops all of it. Nothing depends on an animation to be readable.

## Words

Short. A name, one line, one button. No paragraph before the first thing you can touch. No "Welcome to…", no exclamation marks, no invented facts, numbers or progress.

## What in the preview is only for the preview

- Fixed pictures instead of the live scene: `img/sky.jpg`, `walk`, `first`, `above`, `l-*` and so on. In the game the camera shows the real thing, in every light.
- The person as a series of pictures. In the game: the real character.
- Example progress ("Done", "2 of 5 found"), example times and straight-line distances. In the game: the saved game and the real route from `twin/world/router.mjs`.
- The button "See the ending". It shows the moment; the game does it when the quest is really finished.
- Six places. The game has all of them.

## Not in the preview: build it from the same parts

The game has more than the preview. Do not fall back to the old panels for these:

| Needed | How |
|---|---|
| All 311 places | Places keeps the row list. On top one search line; kind as icons in one line; district as a choice. Nearest first, 12 rows, then "Show more" |
| Today or Vision | one switch at the right end of the second row, on the map only. "Proposals only" becomes a row in Layers |
| Walking inside a building | same as walking: the name of the room appears once; "Step outside" is the thing you can do; floors by the stairs, or Up and Down as two `.btn` |
| Riding, driving, gliding | same as walking; the compass shows the goal; "Get off" is the thing you can do |
| Talking to a neighbour | the camera stays near both people; name in gold, one or two sentences at a time in a `.frame` at the bottom, answers as `.row`. Never a full page |
| Lessons, design table, song | `.frame` over the scene, the same buttons. The content stays Mark's |
| Notes, add and edit | Study, Notes: rows plus one `.frame` with the fields |
| Other people, voice, rooms, invitations | Journey, Neighbours, group "Here now". On screen only a small face with the name |
| Something is loading | the ring of the portal, drawn slowly, one line of text. No spinner, no empty screen |
| Something is missing or offline | one line that says what, and one button. Never an error code |
| Not signed in | the game works. Where an account is needed: one line and one button |
| Phone, walking | left thumb moves, right thumb looks; Jump, Run and Use as round glass buttons with the same icons, at least 48 px |
| Pages with long lists (buildings, library, drawings) | rows with a picture, a `.frame` for the chosen one, over the live land |
