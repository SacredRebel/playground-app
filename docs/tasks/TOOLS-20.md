# The 20 game tools: who uses which, for what

25 December 2026, by the architect. Paul: "make sure that we use every single one of them at certain capacity" and "make sure that they are being used and not just looked at."

## How it works
- Every tool has **one job and one owner**. The job is done in or for our games, never as a second game.
- A tool counts as **in use** only when its proof column holds a commit or a picture. Reading about it is not using it.
- Every report ends with a short table: tool, what you made with it, proof. No tool used in that round: say why in one line.
- Players download the result, not the tool. The land runs on three.js; no second engine is loaded into it.
- Phone first. Measure picture time (middle and worst) and download size before and after. Slower: it does not go in.
- **Downloads and installs wait for Paul's yes**, with the size named. "Yes needed" below means: do not install yet.
- Nothing by Mark is overwritten. A better version of his model is a new file beside his.

## The list
| # | Tool | Its job for us | Owner | State today | Proof |
|---|---|---|---|---|---|
| 1 | Game Studios | Its checklists before every release: `smoke-check` (mobile), `asset-audit` for every new model, `perf-profile` for every slow spot, `consistency-check` for names and quests | Architect, all | In use | `asset-audit` run on the 70 models in the map repository, 25 Dec |
| 2 | Unity MCP | Study only: camera and animation settings from its samples. Unity itself is a very large program and its web games open slowly on phones | Architect | Parked, Paul decides | |
| 3 | Blender MCP | Lighter far-away versions of buildings, merged parts, clean collision shapes | Map agent | Works on this PC | trial merge: 342 pieces to 100 |
| 4 | Godogen | Quick throwaway tests of a movement or a game idea inside Godot, before we build it for the web | Worlds agent | Yes needed (1 MB) | |
| 5 | three.js | The engine of both games | All | In use | both live games |
| 6 | Babylon.js | Second opinion on a model that looks wrong: open it at sandbox.babylonjs.com. Nothing to install | Map agent | Ready | |
| 7 | Phaser | One small flat puzzle inside a quest, loaded only when it is opened | Worlds agent | Yes needed | |
| 8 | Godot | Test room for walk, slope and horse settings. The numbers go into our web game | Worlds agent | Installed, 4.7.2 | |
| 9 | TRELLIS.2 | A picture becomes a 3D prop: crystal, lantern, bench. Then lightened in Blender. Runs online | Map agent | Ready | |
| 10 | Terrain3D | Ground blending tests in Godot (rock, grass, path). Our land itself stays the measured one | Duet | Yes needed (46 MB) | |
| 11 | Material Maker | Our own seamless ground, stone, wood and clay textures | Duet (first one by the architect) | In use: the stone floor of the commons, 41 kB | Worlds `097925f`, `assets/materials/README.md` |
| 12 | Blockbench | Small low-poly props at web.blockbench.net. Nothing to install | Duet | Ready | |
| 13 | Jolt Physics | One fair comparison with Rapier: horse, slope, stairs. It replaces Rapier only if it is smoother on a phone | Worlds agent | Yes needed (47 MB on the PC, players get far less) | |
| 14 | Rapier | Walking, jumping and riding in the Living Earth | Worlds agent | In use | `worlds/living-earth/KitPlay.tsx` |
| 15 | Effekseer | Portal, crystal, water and quest-reward effects | Architect | In use: golden light when a step is done | Worlds `097925f`, `living-earth/kit/Light.tsx` |
| 16 | Recast | People and animals find their way around buildings, water and steep ground | Worlds agent for the Living Earth, map agent for the map | In use for the village: 91 test trips, 7.6 km became 7.1 km, a third of the turning | Worlds `097925f`, `living-earth/kit/ways.ts` |
| 17 | ComfyUI | Pictures for signs, cards and places. The desktop app is installed; without a graphics card it is slow, so small pictures only | Duet | Installed, not tried | |
| 18 | Pixelorama | Small animated pictures for effects and icons | Duet | Yes needed (42 MB) | |
| 19 | ACE-Step | One quiet piece of music per world. Runs online | Worlds agent | Online page failed twice on 25 Dec, try again | |
| 20 | Chatterbox | Spoken lines for the people in the story. Runs online | Worlds agent | Works, first line made, not shipped | see voices |

Today our games have no recorded sound at all: every tone is made by code. Tools 19 and 20 fill the largest gap.

## Three rules learned today
1. **Voices.** The online Chatterbox page uses a preset voice that imitates a character from another game. Nothing made with it ships. A voice needs a recording whose owner said yes.
2. **Blender in scripts.** Always give it its own settings folder, or it clears files of Paul's add-ons: `BLENDER_USER_RESOURCES=<empty folder in your scratch space> blender -b ...`. Never start it with factory settings on his own folder.
3. **Merging buildings.** Doors and stairs that move or are walked on stay separate parts. Check first that the game really loads the file you want to improve.

## First jobs, after the open work
- **Map agent:** 3 and 6 on the heaviest building the map really loads (`twin/data/placements.json`): a lighter file beside the original, both measured on a phone-sized screen. Then 9: one crystal or lantern.
- **Worlds agent:** 8: walk, slope and horse settings, compared with what we have. Then 19: one minute of quiet music for the Living Earth, off until the first tap, with the sound setting that exists.
- **Duet:** 12: three small props for the village. 11 now, 10 as soon as Paul says yes, together with the nature work.
- **Architect:** 1 on both games before each release. 15: a light for the portals next.

## Where the three new tools are (25 December, Paul said yes)
On Paul's PC, in `C:/AI-Work/Sacred-Rebel Ai/runtime/workspace/game-tools/`: nothing to download again.
- **Material Maker** 1.8 in `material-maker/`. It exports without a window: see the three steps in the Worlds repository, `assets/materials/README.md`. Start from one of its examples, change the colours to ours, ship 512-pixel WebP.
- **Effekseer** for the web, 1.80.8, in `effekseer-webgl/`, with ready samples in `Resources/`. Reuse `kit/Light.tsx`: it draws into the game's own picture and loads in a quiet moment. Three things cost time: the helper object must not have `colorWrite: false`; on High the picture is not yet in screen colours, so the light needs more strength there; check at 390 px that an effect is not wider than the screen.
- **Recast** 0.44.0 as `@recast-navigation/core` and `generators`. Reuse `kit/ways.ts`: it answers the same four questions as three-pathfinding, so the old one stays as the fallback. For the map, the same file works on the merged building footprints.
- Files made with them live in `assets/export/worlds/earth-kit/`. The folder `living-earth/` beside it is rebuilt every time and ignored by git.

`097925f` goes live after its test round.
