# Update, 25 December: where everything stands, and what comes next

From the architect, for Claude Duet. **Read this first.** Where an older file in this folder says something else, this one counts. It replaces the step list in `BIG-UPDATE-1224.md`.

## Your work: what happened to it

| Your work | Where it is now |
|---|---|
| New game menu (G5), map | live since 24 December |
| New game menu (G5), Worlds | live since the night to 25 December (`06482d1`), without `?menu=new` |
| Mark's overnight work on the map: twelve temple rooms, open world, horse | live, on the slopes of the land as it is |
| Mark's sanctuary activities, Worlds | live |
| Mark's console look with the calmer High (`duet/G-land`, `a2a13cb`) | merged into `duet/G-interface` (`7e9f710`). Paul picked the calmer High. |
| `duet/G5-change-over`, Worlds (`eec1368`) | merged into the same version. Its longer waits are kept. |
| Playground P1 to P9 | live |

Nine files collided when `duet/G-land` came in. Most were the same change made on both sides; both sides are kept. Nothing of yours or Mark's was dropped.

**All your branches for Worlds and the map are used up.** Please do not push to `duet/G5-change-over`, `duet/G-land` or `duet/G-interface` any more. Start new work from `main`.

## What changed on our side

Paul played both games on a phone for the first time and found it hard to use. So the phone came first.

**Worlds, being tested now**
- One walk, one thumb stick and one camera in every world. The captured walk is no longer only in the village. The four arrow keys on the phone are gone.
- Jump, sprint, riding, animals and talking work by thumb.
- Menu on a phone: smaller cards, the whole page scrolls, a clear X back to the land, every button at least 44 px.
- Before a link in the menu leaves for another world, the game asks. A door in the land goes straight through.
- Already live: talks sit in a strip along the bottom, and the person stays in view.
- Eight neighbours have their own look, the same in the land, in the talk and in the Journey.

**Map**
- Live: captured walk and run, a drag looks without catching the mouse, horses to ride, solid walls and floors, steps you can climb.
- Being tested: the same phone menu, stick and thumb buttons as in Worlds (`duet/G-phone-map`).
- Ready, waiting for Paul: a wave of light that opens the map (`map/M7-wave-opening`).

`app/src/menu` in Worlds and `twin/menu` on the map are the same files with one fingerprint. A change in one goes into the other.

## Who works where now

| Files | Who |
|---|---|
| `app/src/menu/*`, `app/src/game/new-menu/*`, `twin/menu/*`, `twin/menu-map.mjs`, `twin/menu-stage.mjs`, `twin/play/input.mjs` | the architect |
| Worlds: walking, talks, quests, travel, `living-earth/*` | the Worlds agent |
| Map: `twin/index.html`, `twin/aerial.mjs`, `twin/wave*.mjs`, buildings, animals | the map agent |
| Map: `twin/nature.mjs`, `twin/walk-nature.mjs` | **you** |
| All of `playground-app` | **you** |

This changes the older rule that the menu belongs to you. If you find something in a file of somebody else, write it in your report and do not change it.

## Your next tasks, in this order

### 1. P11: Playground on a phone

The same complaint Paul had about the games counts here: too big, too much on one screen, not clear how to open, close and get back.

- Walk through every page at 375 x 812 as a new visitor, from the first link on. Write down where you get stuck, then fix it.
- One clear way to open the menu, one clear way back, and the phone's own back button does what one expects.
- The whole page scrolls with the thumb. Nothing is cut off at an edge or hidden behind a bar.
- Smaller cards and less text at once. Buttons at least 44 px, text in fields at least 16 px, so the phone does not zoom in.
- Pressing a button opens things in the page. No cards popping up over the screen; Paul does not like that in Playground.
- From `REVIEW-1.md`, if still open: Help in four short groups with every sentence kept, and the yellow notes on Missions and Wallet closed at the start with the label visible.
- The computer version stays as it is. This is polish, not a redesign, and nothing is removed.

Branch `duet/P11-phone`. Done when: pictures before and after of every page at 375 px, all tests green.

### 2. M8: trees and ground on the map

- Fifteen oaks are missing near the walker. Start at `twin/walk-nature.mjs`, around line 171.
- The far trees have another colour than the near ones. Start at `twin/nature.mjs`, around line 130.
- Then bring the calmer High from Living Earth to the ground and grass of the map, if it can be done in your two files. If it needs `twin/index.html`, stop and describe the few lines you need.
- Low must not get slower than today, and High must stay close to it. Paul's computer has no graphics card. Measure both side by side on one machine.

Start from `main` after `duet/G-phone-map` has landed there. Branch `duet/M8-nature`. Done when: pictures of the same five views before and after, and the times.

### 3. Then stop and report

One report in `docs/tasks/done/`, with the commits, the pictures, the times and what you did not check. The next list comes after that.

## How we land things

- Push your own branch. Wait for one complete green round; a new push cancels the one that is running.
- The architect merges to `main` and publishes, in all repositories.
- Merge, do not squash or force. Nothing of Mark's is deleted or overwritten.

## Stays as it is

- No database change, no payment, token or wallet switch, no multiplayer switch.
- No new downloads or packages without asking, with the size.
- The land is a proposal and is not acquired. The labels stay.
- Private things stay private: no names of partners in code, commits, reports or pictures.

## Waiting for Paul

The Temple of Resonance, Mark's five garden plots, the wave opening, and on lemuria.life the form that reloads and the three pairs of pages.
