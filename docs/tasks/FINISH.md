# Add-on: put it all together, once

Written 23 December 2026 (evening) by the architect, for Claude Duet. **This does not stop or change what you are doing.** Finish your current task, keep your order (X1 to X4, Q0 to Q4), and plan the points below into your run where they fit best. You decide the order; this is a list, not a schedule.

## What you deliver

**One finished branch per repository, `duet/release`,** that contains everything and is tested as a whole. Then you land it on `main` in Worlds and in the map, under the conditions in [NEW-INTERFACE.md](NEW-INTERFACE.md), and carry on there with the new interface. The architect publishes the map and checks both.

## What is new and belongs in it

### 1. The partner's welcome and the ranch gate (black-mountain-spatial, `map/partner-welcome`, `3260f8d`)

Finished and tested: a ranch gate in Vision where the driveway meets the highway, open for everyone, and a private entrance for one partner behind an encrypted link. Merge the branch as it is.

- It overlaps with Mark's open world in `twin/index.html`, `twin/visitor-person.mjs` and the changelog. Keep both. With a private link the partner's character wins; without one, Mark's rule for the visitor's own character counts.
- The `.bin` file is sealed on purpose. Do not open, rename or repack it. You do not get the key. The architect tests the private entrance.
- Never write the partner's name in code, commits, reports or pictures.
- Your part of the check: without a link nothing about him shows, the gate stands on the ground, and you can walk through it both ways. A wrong key opens the normal map.
- The two plain white sound stages are the first thing seen behind the gate. Give them priority in Q1.

### 2. Mark's newest work (pushed today, all of it is wanted)

| Branch | What | Note |
|---|---|---|
| map `l70/open-world-engine` (`239d3e7`) | find 311 places, routes, travel on foot, bicycle, horse or car, compass | the biggest piece; measure the speed before and after |
| Worlds `L70-02-render-engine` (`66a8744`) | light and materials, now lighter | newer than the version in your X1 task; use this one |
| Worlds `L70-04-living-nature` (`fbd5fd7`) | plants, plots, shared sky | overlaps with L70-02 in five places |
| Worlds `L70-06-story` (`aac66cd`) | a story in twelve quests and 29 more | |
| Worlds `L70-07-live` (`11de789`) | shared doors, smoother movement of others | multiplayer itself stays switched off |
| Worlds `L70-08-spatial` (`f5bf00d`) | hands and headset | overlaps with L70-07 in one place |
| Worlds `character-to-map` (`9ea53d3`) | your character comes with you to the map | belongs with the open world above |

Look again for newer versions of these branches just before you put everything together. Merge Mark's commits, do not copy the files. Never push to Mark's branches.

If one of them breaks something or makes the game slow and you cannot fix it soundly, leave that one out, keep the rest going, and say so in the report. Nothing of Mark's is deleted.

### 3. What you already pushed

Your X and Q tasks, `duet/M6-light-doors`, and `pg/duet-all` in the Playground, with its latest changes. The Q4 experiment stays a comparison and does not go into the map. The `*-lab` branches stay out, except for results you need.

## How it should feel together

One land, one entrance, one menu. Explore, Places, Walk in, the portals, riding and the gate must read as one game and not as separate add-ons. No second button for the same thing, no new pages.

## Limits that stay

- No database change, no payment or token switch, no multiplayer switch.
- `worlds/W2-one-control` belongs to another agent. Do not merge it.
- The land is a proposal and is not acquired. The labels stay.

## Check the whole, not only the parts

1. All tests in each repository, on the finished branch.
2. One visit from start to end, on 1366 and 375 px: Playground, map, gate, walk, ride, a building, a portal into Worlds, and back.
3. Times against today's `main` on a computer without a graphics card: first view, longest freeze, drawing time from the air and on foot. The map must not be slower than today.

## Report

One file, `docs/tasks/done/RELEASE.md`: the version of `duet/release` in each repository, which branches are inside, what was left out and why, the times, pictures before and after, and what you did not check.
