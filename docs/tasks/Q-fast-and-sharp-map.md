# Lane Q: the map opens fast, looks sharp, and shows Mark's buildings from above

Written 23 December 2026 by the architect, for Claude Duet. **Do lane X and this lane in one run**, X first, then Q0 to Q4. Paul gets everything together and publishes once. The rules in [START-HERE.md](START-HERE.md) stay: own branches, no push to `main`, no publishing, nothing of Mark's deleted, no new pages.

Paul's wish: the map loads faster, runs on weak and strong devices, and looks as sharp as the device allows, up to 8K. He also wants Mark's Quanta idea taken further: things that always turn the right picture to the viewer.

## What was measured (Paul's PC, no graphics card, 1366 × 768, 23 December)

- Loading: the download is 11.6 MB. **The wait is mostly work, not download.** About 2 s went into checking every tree against every driveway point. About 3 s goes into preparing shaders (`onFirstUse`), most of it in one block in `warmWalk()`.
- The driveway part is already solved, see Q0: first view 2.2 s to 1.0 s, total frozen time 4.4 s to 1.9 s, picture identical.
- Drawing from the air: about 27 ms a frame, 1.7 million triangles, 720 draw calls. 70% resolution saved nothing, 50% saved about 6 ms. So on this PC **triangles and draw calls cost more than pixels**. The far hills (`surroundings`) alone are 346,000 triangles.
- The per-part times were noisy. Measure again before you optimise a part.

## Q0. Faster start (black-mountain-spatial, first commit of `duet/Q1-buildings`)

The change is finished and tested, but not on any branch and not live. Apply it: `git am <path to>/docs/tasks/Q0-faster-start.patch`. It touches one line, `placeTrees()` in `twin/index.html`: each tree only checks the driveways near it. If X2 changed that line, make the same change by hand. Check: 13,103 trees before and after, same picture, all map tests pass.

## Q1. Mark's buildings from above (black-mountain-spatial, `duet/Q1-buildings`)

Each later map branch (Q2, Q3) starts from the one before, so that the last one contains everything.

The white blocks on the map are **not** far copies of Mark's models. They are massing blocks for his drawings that have no 3D model on the map yet (`concepts.list`, 42 of the 60 sites). 64 cluster homes are plain boxes too.

1. X2 brings nine of Mark's residences. Check that their blocks disappear and the models show from the air.
2. List every remaining block: does a finished model exist on any branch of Mark's? If yes, place it at its existing site. If no, list it for Mark. Never invent a model and call it his.
3. Blocks without a model: keep them, marked as early concept, but give them roof, wall colour and openings from the drawing's own spec, so that they read as buildings. One shared material set, instanced.
4. Choose the near or far copy by **size on screen**, not by a fixed 160 m. A large estate seen from the air may deserve its near copy; a shed does not.
5. Send one picture from the same camera before and after.

## Q2. Lighter to draw (black-mountain-spatial, `duet/Q2-lighter`)

1. Shader preparation: spread `warmWalk()` over several frames, and share materials so there are fewer variants. No single freeze above 200 ms on Paul's PC is the goal. The first step of a walk must stay smooth, because that is why `warmWalk()` exists.
2. Fewer triangles where nobody can see them: far hills, terrain regions behind the camera, distant slopes.
3. Fewer draw calls from the air: 720 today. Merge or instance far copies that share a material.
4. Load the walking person when the walk starts or the map is idle, not in the first seconds.

## Q3. As sharp as the device allows (black-mountain-spatial, `duet/Q3-sharp`)

1. While the camera moves: today's behaviour, resolution follows speed (`keepSmooth`).
2. **When the camera stands still for about half a second: draw one frame at the full resolution of the screen**, above the present limit of 2, up to the graphics limit and up to 7680 pixels wide. Go back at the first movement. Do it in tiles if one frame takes more than 100 ms, so that the page never freezes.
3. Strong devices also get finer textures and near models further out, by measured speed, not by device name. Nothing extra is downloaded on a weak device or with data saver on.
4. The aerial photo has its own limit. A sharper frame cannot show detail that the photo does not contain. Say in the report where that limit is.

## Q4. Experiment: a sphere of views (lemuria-worlds, `duet/Q4-view-sphere`)

The map already does this for the far trees: `treeAtlas()` in `twin/nature.mjs` photographs each tree from five heights and a flat card shows the right one. Take the same idea to buildings.

Take **one** building, the Octave Hearth House, and compare three versions at the same distances (50, 150, 400 m):

| Version | What |
|---|---|
| A | today's far model |
| B | view sphere: pictures from all sides on an octahedral grid, with colour, normals and depth, blending the nearest three |
| C | 3D Gaussian splats: Quanta's soft ellipses, but in space. This is the real 3D version of Mark's idea |

For each: file size, memory, milliseconds a frame on a weak PC, and a picture beside the full model. Also store B's pictures once as `.q2` and once as WebP.

**Quanta was already tested on the map** (a 384 px piece with trees, compared with the original; higher is better):

| Size | Quanta | WebP |
|---|---|---|
| about 25 KB | 27.0 dB, trees smear | 32.7 dB |
| about 58 KB | 30.4 dB, soft | 41.0 dB |

So the 2D version does not make the map lighter at the same quality. Mark's rule that maps do not use Quanta stays. It is still good for skies and soft backgrounds.

Expect B to win at a distance and A near by. C needs sorting and draws many layers, which is heavy without a graphics card. Test it, do not assume it. **Nothing from Q4 goes into the map before Paul has seen the comparison.**

## Report

For each task: branch and version, times before and after (median of three loads and one minute of moving), pictures from the same camera, and what you did not check. Write it to `docs/tasks/done/Q<n>.md`.
