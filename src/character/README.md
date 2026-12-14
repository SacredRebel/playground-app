# Character kit

Every generic character feature lives in this folder and nothing in it imports from outside it
(`tests/character-kit.test.ts` enforces that). Peer packages: `react`, `three`, `@react-three/fiber`.

| What | File |
|---|---|
| Realistic humans A / B (downloaded on use, hash checked) | `stock-avatars.ts`, `data/stock-human-avatars.v1.json` |
| Rig and 13 movements (Higher Self motion v5) | `avatar-pilot.mjs`, `higher-self-motion.mjs` |
| Face expression and size sliders | `stock-preset.mjs`, `HumanModel.tsx` |
| Own GLB import (20 MB, self-contained, checked) | `avatar-glb.ts`, `HumanAvatarContext.tsx` |
| Skin, hair, eye and top colours on the humans | `dye.ts`, `masks/` (`scripts/make-dye-masks.py`) |
| Flat "simple figure" and the `Character` switch | `Character.tsx` |
| Outfits: whole-body looks a community registers | `outfits.ts` |
| Walking controller and follow camera | `walk.ts` |
| Character card for community worlds | `card.ts` |
| Inventory slots (empty until B-08 / B-09) | `inventory.ts` |
| Saved choice on this device (swap for accounts at B-09) | `character-store.ts` |

## Use it

```tsx
import {HumanAvatarProvider, Character, useWalk, circleBounds, FollowCamera} from './character';

<HumanAvatarProvider ownerId={accountIdOrNull}>
  <Canvas>
    <Character appearance={{skin, hair, outfit}} position={position} animated />
    <FollowCamera target={position} />
  </Canvas>
</HumanAvatarProvider>
```

The provider must sit above the `Canvas` host component; `@react-three/fiber` 8 forwards the context into the scene.

## The character card

When a person walks into a community world, Playground adds `#character=<base64url JSON>` to the
world's address (`card.ts`). The fragment never reaches a server.

```json
{"v":1,"body":"aarav","colors":{"skin":"#b57a55","hair":"#33251d","outfit":"#176b5b","eyes":null},"outfit":null,"items":[]}
```

`body` is `aarav`, `ananya`, `figure` or `null`. A colour equal to `naturalColors` means natural.
`outfit` and `items` stay empty until community looks and the ledger (B-08) exist. No name, email or
file name is ever included. A world must validate the card before using it.

## Consuming it from lemuria-worlds (pinned package)

The folder is self-contained, so another app takes it at a fixed commit and never edits the copy:

1. Pick a Playground commit and record it, e.g. in `app/src/vendor/character.lock` (`<sha>`).
2. Copy `src/character/` from that commit into `app/src/vendor/character/`
   (`git -C playground-app archive <sha> src/character | tar -x --strip-components=2 -C app/src/vendor`).
3. In CI, redo the copy into a temp folder and `diff -r` it against the committed one.
4. Upgrade by changing the sha. Community assets (Lemuria's linen) stay in the community's repo and
   are registered as `Look` entries.

Publishing it as a real package (`@sacredrebel/character`) can come once a third app needs it.

## Licences

- Stock humans: Microsoft Rocketbox, MIT (`public/assets/rocketbox-license.txt`). The two GLBs are
  committed in `public/assets/stock-humans/` (see its `SOURCE.md`) and served from our own site first;
  the pinned upstream URL is the fallback. Both copies must pass the same size, git blob and SHA-256 checks. `masks/` are derived from their textures (same licence).
- `three`, `@react-three/fiber`, `react`: MIT.
