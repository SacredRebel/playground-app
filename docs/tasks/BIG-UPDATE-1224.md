# The big update, 24 December

One list for everybody. The order counts: a step starts when the one above it is done, unless it says "at the same time".

## Where things stand

| Part | State |
|---|---|
| Black Mountain map | Release `3698f35` is live since 24 Dec, 21:50 UTC. The new menu is in it, but only shows with `?menu=new`. |
| Lemuria Worlds | `ba85a25` is live. Same: the new menu only shows with `?menu=new`. |
| New menu for everybody (G5) | Built on `duet/G5-change-over` in both repositories. Not on main: no test round has finished, because each new push cancels the one before. |
| Controls in homes, drawn buildings, estates, Masterworks | Fixed on `worlds/clean-controls` (`cd197db`), on top of G5. Not on main yet. |
| Mark: open world and new horse, resonance, sanctuary activities | Tested, waiting on `duet/Mark-overnight` and `duet/Mark-sanctuary`. Not on main. |
| Mark: the console look (`worlds/L73-console-look`) | Not merged anywhere. 18 to 25 files collide with main. |

## The steps

| # | What | Who | Done when |
|---|---|---|---|
| 1 | **Freeze G5.** No push to `duet/G5-change-over` in either repository until its running round has finished. Collect small fixes locally. | Claude Duet | one complete green round per repository |
| 2 | **Worlds: G5 to main**, then `worlds/clean-controls` | Claude Duet lands G5, the architect lands the controls | worlds.lemuria.life opens with the new menu, no `?menu=new` needed |
| 3 | **Map: G5 to main**, then publish | Claude Duet lands, the architect publishes | the map opens with the new title screen; the door to Worlds and back works |
| 4 | **Mark's two branches** on top, in both repositories | Claude Duet | the two small collisions (`MasterworkView.tsx`, `tests/m2-places-browser.mjs`) keep both sides; nothing of Mark's is lost |
| 5 | **Map M3**, at the same time as 1 to 4: recorded walk and run instead of the calculated one, a drag never captures the mouse, clean stopping, horses on the land with "E  Ride" | map agent, `map/M3-walk-and-ride` | played in Edge, feet slide 2 cm a step at most |
| 6 | **Worlds W2**, at the same time: stopping, "E" on animals and a horse to ride in Living Earth, Courtyard, Sanctuary, Seven Worlds, Future Earth, Builder | Worlds agent, `worlds/W2-controls-rest` | same keys and same directions in every world |
| 7 | **Mark's console look**, as a package of its own after 2 to 4. Keep main's file wherever a line names `estate-oak-sanctuary.light`. Measure on a weak computer first: High is much heavier. | Claude Duet | low setting no slower than today |

## Who may touch what

- `menu/*`, `new-menu/*` and everything that draws the menu: Claude Duet only.
- Walking, looking, stopping and riding: the map agent and the Worlds agent. In `twin/index.html` the map agent changes only the walking, look and input parts.
- For the way back, `duet/before-release` stays where it is in both repositories.
- Nothing of Mark's is deleted or overwritten. If something collides, keep both and say so.

## Found on the way

- Worlds: `app/src/game/mouse-look.ts` is the one way to look around. Use it, do not write another.
- Worlds: `tests/place-interactions.test.ts` imported one name twice, so its 31 tests did not run here. Fixed in `cd197db`.
- The failed browser check on Worlds main (`ba85a25`) was GitHub not answering for the mask pictures. G5 already serves them itself.

## Waiting for Paul

- The light on High in Worlds.
- Mark's five garden plots.
- The Temple of Resonance.
- lemuria.life: the form that reloads, and the three pairs of pages.
