# Spatial comfort, AR placement and browser fallback

Builds on the existing spatial engine from PRs #50, #53, #55 and #58, as reconciled in #60 (`review/claude-integration-batch1`). It uses the same `WorldXR` and `SanctuaryXRStage` components for all seven worlds and adds no new framework or session implementation.

## What changed

### Headset navigation and comfort (VR)
- **Snap turn** on the right stick (15°, 30° or 45°). It fires once per flick: it triggers past 0.75 and re-arms below 0.3. **Smooth turn** is optional, and turning can also be switched off.
- Turning rotates the WebXR reference space **around the user's head**. One flat yaw offset is composed on the base space, so the chain of offset spaces never grows.
- **Comfort vignette.** A head-locked ring narrows only during artificial motion (stick walking or smooth turning), never with physical head motion.
- **Seated mode** raises the eye point by 45 cm on `local-floor`.
- **Controller roles.** The left stick walks (when enabled) and the right stick turns. With a single controller, the stick walks when walking is on and turns otherwise. Pressing the right stick re-centres on the last safe point. Trigger or pinch still teleports.
- Presets: Gentle, Standard and Experienced. Settings persist only in this browser's localStorage.
- `xr-comfort.ts` and the `ComfortSettingsPanel` replace the old single "slow VR locomotion" checkbox in the gallery.

### Architectural AR placement
- **Tap to place** at the touched point. This uses the transient-input hit test where it is supported and falls back to the centre reticle.
- **Drag to reposition.** The model keeps its orientation, and moves under 5 mm are ignored to avoid jitter.
- **Pinch to scale** (25%–400%) and **twist to rotate** (5° steps) through a transparent DOM-overlay gesture layer. While two fingers are down, a shared lock stops those touches from being treated as taps.
- **Anchors.** The `anchors` feature is requested as optional. When it is granted, the model follows an `XRAnchor` through relocalisation. A stored correction (H⁻¹·P) keeps the user's chosen orientation after a drag.
- **Tracking recovery state machine** (`ar-placement.ts`):
  - On tracking loss the model is hidden instead of swimming.
  - It reappears only after 8 stable frames.
  - Anchored models wait up to 3 s for the anchor, then fall back to the last pose with a hint.
  - Unanchored models lost for over 4 s show a drift hint.
  - After a reference-space reset, anchored models are kept and unanchored ones are cleared.

### Mobile and headset performance
- The starting quality comes from device hints: Save-Data, ≤3 GB memory, or a mobile device with ≤4 cores starts in Battery saver.
- A frame monitor switches to Battery saver **once**, after about 2 s of frames more than 25% over budget. It ignores the first 30 frames, never switches back up, and never overrides a quality the user picked.
- **Headsets:** Battery saver sets framebuffer scale 0.8, applied before `setSession`. Balanced mode now also shows the **architectural landmark layer in VR and AR**, which previously appeared only in the browser viewer. It uses plain materials, without the micro-detail shader.

### Accessible fallback
- `SpatialAccessPanel` lists every way to explore the current world on this device and recommends one. Each option is checked against a real capability (secure context, `isSessionSupported`, `relList.supports('ar')`, WebGL). Unavailable options say why.
- **Android Scene Viewer** is a new route for Android browsers without WebXR AR. The intent is only built for same-origin `https` `/worlds/ar-miniatures/*.glb` paths.
- **Static AR miniatures** are committed in `public/worlds/ar-miniatures/`. Each one is the base, detail and landmark layers merged and wrapped in the world's tabletop scale.
  - Vertices are welded losslessly, and colours are stored as normalised 8-bit RGBA. Both are core glTF 2.0, with no extensions.
  - Total is 8.34 MB, 25% under the 11.16 MB of source layers.
  - Built by `scripts/build-ar-miniatures.mjs` and checked by `scripts/validate-ar-miniatures.mjs`.
- Keyboard, gamepad and button controls are unchanged and are now described in the panel.

### Future Earth and Black Mountain in the World Builder
- `masterplan-templates.ts` builds World Builder layouts from the existing data files; nothing is invented:
  - `bmr-phase-1` to `bmr-phase-3` come from `future-earth-world.v1.json` portals, filtered by `modelPhase`. Zones map to kit pieces, and the masterplan disclaimer is attached.
  - `future-earth-<region>` gives one piece per regional theme. Antarctica is labelled virtual-only.
- `/world-builder?template=` resolves these new ids as well as the existing ones. The template picker lists them in a collapsible group, and the disclaimer shows under the page heading.
- Entry points:
  - Black Mountain phase explorer: "Plan phase N in World Builder" and "Walk the phase N layout".
  - Future Earth region pages: "Open in World Builder".
  - Seven Worlds gallery: links from the Black Mountain and Future Earth cards.
- All layouts stay `concept_only`. None is surveyed, entitled or geographic.

## How it was tested (sandbox; commands and results)
| Check | Result |
|---|---|
| New unit tests: `xr-comfort`, `ar-placement`, `xr-performance-fallback`, `masterplan-templates` | **30/30 pass** |
| Full test suite (163 pass / 16 fail) | The 16 failures are identical before and after this change. They come from the local vitest stand-in, which lacks mock APIs such as `mockResolvedValueOnce`, `.rejects` and `toHaveBeenCalled`. None are spatial. |
| Strict `tsc` on the 5 new lib modules and their imports | pass |
| Syntax compile of all 9 changed `.tsx` files | pass |
| `node scripts/validate-ar-miniatures.mjs` | 7/7 PASS: bounds, indices, root scale, manifest sha1, every primitive identical to source |
| Validator negative test (one flipped byte) | fails as expected |
| Render comparison, headless Chrome with SwiftShader WebGL: `scripts/ar-miniature-render-check/render.py` | **0 changed pixels** source vs miniature for all 7 worlds; max channel delta 1. See `evidence/ar-miniatures-source-vs-miniature.png` and `evidence/ar-miniatures-render-comparison.json`. |
| Existing validators: `validate-world-landmarks`, `gallery-architecture-qa`, `validate-sanctuary-production` | pass |

### Not run here
- `npm ci`, the full-app `npm run typecheck`, lint, real vitest and `npm run build`. Package installs are blocked in the agent sandbox.
- CI cannot run either. GitHub Actions jobs on this repository are currently refused with "recent account payments have failed or your spending limit needs to be increased" (checked on #55, #58 and #60). Once billing is fixed, `phase-gate` and `seven-worlds-visual-evidence` run on this PR; the latter now also validates the AR miniatures.

## Device matrix — nothing below has been tested on physical hardware
No headset or phone was available to the agent. Every row is **untested** until someone records the device, browser version, observed behaviour and screenshots.

| Device / browser | Path | Status | What to check |
|---|---|---|---|
| Meta Quest 3 / 3S, Meta Quest Browser | WebXR VR | Untested | Snap turn direction and pivot, vignette visibility, seated lift, right-stick recentre, teleport, landmarks frame rate in Balanced vs Battery |
| Apple Vision Pro, Safari (WebXR flag) | WebXR VR | Untested; flag required | Hand pinch teleport; snap turn needs a controller (gaze/pinch cannot turn) |
| Android phone, Chrome + Play Services for AR | WebXR AR | Untested | Tap-to-place at finger, drag, pinch, twist, anchors after covering the camera, background/foreground recovery |
| Android phone without WebXR AR (e.g. Firefox) | Scene Viewer | Untested | Intent opens, miniature scale (about 2.3 m at Medium; resizable), browser fallback URL |
| iPhone / iPad, Safari | Quick Look (existing USDZ) | Untested in this PR (unchanged path) | Access panel recommends Quick Look |
| Desktop Chrome / Firefox / Safari | Browser 3D | Untested in a real browser here | Auto battery switch message, access panel, comfort panel disabled during sessions |
| Any, with a screen reader | Access panel and comfort fieldset | Untested | Status announcements, labels, keyboard order |

## Known limits
- Snap turn needs `WebXRManager.setReferenceSpace` (three r151+; the app uses r176) and `XRRigidTransform`. Where either is missing, turning silently stays physical-only and seated mode reports "unavailable".
- The vignette has a hard edge; there is no feathered shader.
- Scene Viewer miniatures exclude the instanced trees and flowers that `WorldCraft` generates in JavaScript. The USDZ export includes them.
- In the immersive view the Seven Worlds canvas is still keyed per world, so travelling through a portal still requires leaving the session.
