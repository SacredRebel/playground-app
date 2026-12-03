# Avatar Studio V5 — Higher Self bodies, motion and jewellery

Builds on V4 (PR #52) without replacing the avatar architecture: the same `HumanAvatarContext`, private GLB validator (`inspectAvatarGlb`), consent gate, stock presets, `HumanModel` world runtime and export button.

## What changed
- **Two prebuilt rigged GLBs**, `public/assets/avatars/higher-self/higher-self-{masculine,feminine}.glb` (4.8–5.0 MB, 80 joints, 67 shape keys, 8.3–8.7k triangles, 469/475 accessors of the 512 import budget). Served same-origin and checked against SHA-256 and Git blob hashes before loading. Listed above the existing Rocketbox options in the Higher Self studio.
- **Motion v5**: all ten original clip names are kept, in the same order, now driving 51 bones (spine chain, neck, shoulders, arms, wrists, all fingers, legs, feet) instead of 10. Walk/Run have heel-strike and push-off, pelvis rotation, counter-rotating chest and arm swing. Sit lowers onto a seat with hands on the thighs. Meditation is an easy cross-legged seat with eyes closed and hands on the knees. Speak adds beat gestures and a viseme cycle. Three new conversation clips: **Gesture** (open-palm explaining), **Listen** (head tilt and nod), **HeartGreeting** (hand to heart, small bow). Clips are keyframed in place, not motion capture.
- **Linen wardrobe**: a texture pass recolours the stock garments into natural linen tones with a woven surface, keeping fold shading and skin. Same garment geometry and cut, not new fitted garments.
- **Jewellery**: the existing champagne-gold pendant hangs on a generated cord fitted to each neck, and the cuff is sized to the left sleeve. Both are parented to joints through the inverse bind matrices, so they follow every clip.
- Skin and head roughness tuned (0.62). Face, eyes and hair are the Rocketbox originals at 512 px.

## Evidence
`docs/evidence/higher-self-v5/`: contact sheets (1440 px and 390 px, 27 renders each, every clip, both bodies), face close-ups, two motion videos and `results.json`. These come from Chromium (SwiftShader) running three.js 0.176 in a standalone viewer with zero page errors. They are **not** screenshots of the running app: this environment had no npm registry, so `npm ci`, the Vite build and the app browser suite could not run here. CI runs `scripts/test-higher-self-v4-browser.mjs`, now extended to both Higher Self bodies and all 13 clips.

## Not done / limits
- No new sculpted anatomy, fitted cloth simulation, strand hair or higher-resolution skin/eye textures. That needs Blender/MPFB and an artist (see `import_to_blender.py`).
- No `.blend` committed, because Blender was not available. Sit and Meditation have no IK, so contact with chairs and the floor is approximate. Frame timings are software rendering, not phone or headset.
- The pendant and cuff rights review in the accessory manifest is still open.
