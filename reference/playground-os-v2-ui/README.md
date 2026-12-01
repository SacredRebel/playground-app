# ui/ — the Playground globe

The front end: a globe, a marker for every node, and a side panel. It talks to
the Playground DNA through one interface and does not know, anywhere below
`App.tsx`, whether a conductor is answering.

```bash
npm install
npm run dev        # http://localhost:5180 — tries a conductor, falls back to the mock
npm run typecheck
npm test
npm run build
```

## The two modes

The app decides once, at start-up, and says which it got in the corner of the
screen. Mock mode is deliberately loud — an amber badge reading **mock data ·
nothing is saved** — because the whole risk of a convincing mock is that
somebody demos it and walks away believing a network exists.

| mode | what it does |
|---|---|
| `auto` (default) | ask the conductor; fall back to the mock and report why |
| `holochain` | ask the conductor, and fail loudly if there is none |
| `mock` | an in-memory DHT, no conductor, nothing saved |

Set it with `VITE_HC_MODE` at build time, or `?mode=mock` in the URL when you
want to show somebody the globe without starting anything.

`src/holochain/holochain.ts` is loaded on demand, so a browser in mock mode
never downloads the websocket client at all.

## What is where

| path | what it holds |
|---|---|
| `src/holochain/client.ts` | the interface the whole UI talks to, one method per zome function |
| `src/holochain/holochain.ts` | the real client over `@holochain/client` |
| `src/holochain/mock.ts` | an in-memory DHT with the same rules and the same refusals |
| `src/holochain/rules.ts` | a copy of the DNA's validation, so typing gets an answer without a round trip |
| `src/holochain/types.ts` | the entry shapes, mirroring the Rust structs |
| `src/globe/` | the sphere, the graticule, the markers, and the arithmetic that places them |
| `src/ui/` | the side panel, the source badge, the WebGL error boundary |
| `src/seed/nodes.ts` | the markers the globe starts with |
| `scripts/screenshot.mjs` | opens the built bundle in a real browser and fails on any console error |

## Rules live in two places, and one of them is the authority

The DNA is the authority. `rules.ts` repeats `check_node` and `check_project`
so a person typing gets told what is wrong immediately, in their own words,
instead of a WASM validation error a round trip later. It can drift, so
`rules.test.ts` holds the same cases as the Rust unit tests in
`dnas/playground/zomes/integrity/*/src/lib.rs`. If the two ever disagree, the
TypeScript is what is wrong.

## Proving it draws

A green type-check says the pieces fit; it does not say the page draws. CI runs
this, and so can you:

```bash
npm run build
npx vite preview --host 127.0.0.1 --port 4173 &
npm install --no-save playwright
node scripts/screenshot.mjs http://127.0.0.1:4173/?mode=mock globe.png
```

It clicks a node, waits for the globe to turn round to it, fails on any console
error, and leaves a screenshot behind.

## Migration status

Carried over from `SacredRebel/playground-cosmos-view`:

- [x] the globe, the node markers, the graticule
- [x] `useNodes` (hardcoded) → `nodes.get_all_nodes` / `create_node`
- [x] Supabase client and all client-side AI keys — **gone**, none of it is here
- [x] Sulphur Mountain on the globe, pointing at the walkable world
- [ ] the project canvas → `projects.*` (the client methods exist; the canvas UI has not moved yet)
- [ ] routing and the pages behind the internal markers
- [ ] the design system

Anything that needs a key belongs in `bridge/`, not here. This bundle holds
none and asks the network for nothing but the conductor on localhost.
