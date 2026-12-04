# Globe next: MapLibre / deck.gl (proposal only)

Status: proposal. Nothing here is installed or adopted; it needs Paul's yes first.

## Where the globe is today (U-05)
- One three.js scene (React Three Fiber): NASA Blue/Black Marble Earth, a theme-tinted shader (night lights, day, minimal), one points layer for every community, screen-space clustering (`src/lib/playground/globe/cluster.ts`), DOM labels moved by direct style writes, real-link arcs only.
- Data: the database's public nodes, the static registry, and `src/data/ecovillage-map.json` (6 places, Apache-2.0, built by `scripts/import-ecovillage-map.mjs`).
- Cost: no tiles, no keys, no new runtime dependency. Frame time unchanged from main on SwiftShader (desktop p50 33 ms, phone p50 17 ms).

## Where it stops scaling
- Imagery: one 8k-class texture. Close to the ground (below ~50 km) it blurs; there are no streets, terrain or labels.
- Thousands of nodes still fit the current points layer, but the greedy clustering runs every frame on the main thread; past ~5k nodes it should move to a supercluster-style index.

## Option A: MapLibre GL JS (BSD-3) with globe projection
- Gains: vector tiles, terrain, streets and place names at every zoom; built-in clustering of GeoJSON sources; mature touch gestures.
- Needs: a tile source. Free options without keys: OpenFreeMap or a self-hosted PMTiles file (Protomaps, on our own static hosting). No paid tiles, no API keys.
- Costs: ~220 KB gzip; a second renderer beside three.js (the avatar/world pages keep three.js); the golden sacred-geometry look has to be rebuilt as custom layers.

## Option B: deck.gl (MIT) on top of MapLibre
- Gains: GPU layers (ScatterplotLayer, ArcLayer, TextLayer) for tens of thousands of nodes and arcs, picking, transitions.
- Costs: ~300 KB+ gzip on top of MapLibre; more GPU work on integrated graphics; only worth it at that data size.

## Recommendation
Stay on the three.js globe until real data passes ~2k nodes or ground-level detail is needed. Then try A as a separate "Map" view (zooming past the globe hands over to MapLibre), with self-hosted PMTiles; add B only if arc/node counts demand it. Spike first: one branch, frame times on integrated graphics and a 390 px phone, no change to the Home globe until measured.
