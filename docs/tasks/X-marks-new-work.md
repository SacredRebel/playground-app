# Lane X: bring Mark's new work into the game

Written 23 December 2026 by the architect, for Claude Duet. Paul wants all of this. **Do this lane before you start any other new task.** First finish and push what you have open.

The rules in [START-HERE.md](START-HERE.md) stay: own branches, no push to `main`, no publishing, nothing of Mark's deleted, no new pages. For this lane you may merge Mark's branches **into your own branch**. Never push to his. For X1 you may change his light and material code, because it has to get faster. Keep his authorship: merge his commits, do not copy the files over.

| Task | Repository | Start from | Your branch |
|---|---|---|---|
| X1 Light and materials, but fast | lemuria-worlds | `main` + `worlds/L70-02-render-engine` (`95c982a`) | `duet/X1-light` |
| X2 Nine sacred residences | lemuria-worlds and black-mountain-spatial | your X1 + `worlds/L70-sacred-residences` (`72fb758`); map `main` + `l70/sacred-residences` (`c6e232a`) | `duet/X2-residences` in both |
| X3 Signature Estate 1.2.0 | the same two | your X2 | `duet/X3-signature` in both |
| X4 Temple of Resonance | lemuria-worlds | your X3 + `l71-01/resonance-walkable-v02` (`c016531`) | `duet/X4-temple` |

X1 and X2 together are the first thing Paul wants to see. Push them as soon as they are ready, before X3.

## X1. Light and materials, but fast

Mark's branch gives Living Earth real sunlight, clouds, grass, stone and wood, and room light inside the buildings. It looks much better. It merges into `main` without conflicts, builds, and its tests pass, apart from the ones that need the Oak Sanctuary model, which was missing on the architect's PC.

**The problem is speed.** Measured on Paul's PC (built-in graphics, 1280 x 720, one version at a time, one run each):

| Setting | Place | Today | New |
|---|---|---|---|
| High | architecture | 66 ms | 79 ms |
| High | terrain | 54 ms | 86 ms |
| Low | terrain | 48 ms | 59 ms |

These are times for one saved picture, not frames per second. Use them to compare only.

**Goal:** on High at most 10 % slower than today in every place. On Low not slower than today. Ultra may cost more, but nobody gets Ultra without choosing it.

1. Measure first which part costs the time: switch grass, shadow distances, contact shade, haze, clouds, room light and mirror off one by one. In the terrain picture there were 1,093 draw calls and 6.6 million triangles, so grass, shadows and hidden land are the first suspects. That is a guess, not a finding.
2. Fix the most expensive parts first. Keep the look: sun, clouds, stone and wood must stay on High.
3. `node scripts/render-check.mjs --metrics --detail light,rich,ultra` takes the same pictures every time. Your machine draws in software, so compare old and new on the same machine and never quote those times as real speed. The architect measures again on Paul's PC.
4. Check that the download does not grow for Low: the 1024 material files are only for High and Ultra.
5. The branch also adds a step that compresses models after the build (`compress-models.mjs`). The sites already send models compressed. Show that this step really makes the download smaller. If it does not, leave it out of the build and say so.

**Done when:** pictures of all nine places at Low, High and Ultra, before and after; a table of what each part cost; all tests pass.

## X2. Nine sacred residences

Ready: Pentagram Court, Honeycomb Court, Golden Spiral, Sun Wheel, Ad Quadratum, Sunflower Pavilions, Ring, Pentagonal Tower, Isometric Hex. They replace nine plain blocks on the map. **Not ready, leave them out:** Vesica House (no model) and Spiral Ramp Observatory (its spot is not safe).

1. Follow "Putting it live" in `docs/master-plan/l70-residences/README.md` on the map branch: `deliver.py --apply`, `worlds-integration.patch`, `CIVIC_SITES`, the asset build, `structures.mjs`.
2. The district name for territory M is "Chalets & Ridge Retreat" for now. It is Mark's suggestion.
3. Add the nine to the one Places collection and to the cards on the map, with the same names in both.
4. Repair the building list `assets/parity.v1.json`. It is out of date since the twelve civic buildings, and that makes `checks (journeys)` red. The architect missed it. `node scripts/parity-check.mjs <placements.json> <map commit>` writes it again. Run it last, against the final map commit, and then with `--check`.
5. File hashes in the lists must be made from the files as git stores them (line endings LF), or the check on GitHub fails.

**Done when:** you go from the map into each of the nine, through every room, and back out at the same door; all tests pass in both repositories. Say clearly in which order the two repositories must be published.

## X3. Signature Estate 1.2.0

The files are in the private repository `lemuria-life`, branch `handoff/l69-b-signature-1.2.0`, folder `docs/handoff/l69-b/`. Read its README. **Never merge that branch.** The other repositories are public: take over only what a visitor needs to walk through the house (model, textures, walking data). The PDF, the film, the studio files and the bundle itself stay private.

1. This is a new version of the Signature Estate that is already there (1.1.0), not a second house. Same name, same card, same place on the map.
2. If it does not fit on that place, or the shape on the ground has changed, leave the place alone, write it down and show the house only from Places. Do not choose a new spot.
3. The large model has about 678,000 triangles and 27 MB, the compact one about 250,000 and 9 MB. Use the compact one as standard. Load the large one only on High and Ultra, only when somebody is near, and only if the speed goal of X1 still holds.
4. Use the walking, menus and light of Living Earth. Do not bring in the viewer from the package.
5. People can climb the spiral stair and come down again, and nobody falls through the floor.

**Done when:** you walk from the forecourt to the salon and up to the roof in a browser, with pictures; version 1.1.0 can be brought back with one revert.

## X4. Temple of Resonance

The first version can be walked, but it is not good enough to show: simple shapes, and grass where the rooms should have floors. The detailed parts (seven chambers, 50 craft designs, 50 sounds, the Lotus Court) are zip files that Mark has not put on GitHub yet.

**Now, without the zips:**
1. Give every room a real floor. Use the stone and wood from X1.
2. Bring it into the existing Masterworks viewer as one more place. No new page, no second viewer, no second movement code. The `resonance-preview.html` page does not go to the site.
3. It has no place on the land. Label it "Concept, not placed" and leave it off the map.
4. Keep multiplayer for it switched off. Do not touch the server or the database.

**When Mark's zips are on a branch:** put the detailed chambers and the Lotus Court into the same temple, with light far-away versions, and the sounds behind a tap with volume and mute. Keep the Chamber of Silence silent.

Keep it apart from the Temple of the White Buffalo and the Indigenous Wisdom Center. Those two stay on hold until there is written cultural permission. Make no claims about healing.

**Until the architect accepts it, X4 is not published.**

## For every task

- Report in `docs/tasks/done/X<n>.md`, as described in START-HERE: branch, sha, before and after pictures, tests, what you did not check, questions for Paul.
- Say plainly what you could not test: real graphics speed, phone, headset.
- After this lane, go on with the open tasks in [REVIEW-1.md](REVIEW-1.md).

The Unreal package (L71-04) is not needed now. Do not start on it.
