# Playground OS v2

Decentralized operating layer for people, projects, communities, nodes, apps,
identity, marketplace, governance, and collaboration.

**v2 = Rust backend on Holochain 0.6.x + the existing React Three Fiber globe UI.**
This repo is the canonical monorepo. `playground-cosmos-view` is the v1 prototype
and will be archived after UI migration.

Spec: see "Playground OS v2 — Rust/Holochain Architecture Spec" in the Notion vault (05 Documents).

## Layout
```
dnas/playground/zomes/
  integrity/    nodes, projects   — entry types + validation (Rust -> WASM)
  coordinator/  nodes, projects   — API functions the UI calls
ui/             globe frontend (migrated in Phase 2)
bridge/         Rust Axum proxy for external AI calls (holds secrets)
workdir/        dna.yaml, happ.yaml
flake.nix       Holonix dev environment
```

## Dev setup
1. Install Nix, then enter the dev shell:
   ```
   nix develop
   ```
2. Build zomes:
   ```
   cargo build --release --target wasm32-unknown-unknown
   ```
3. Pack DNA + hApp:
   ```
   hc dna pack workdir
   hc app pack workdir
   ```
4. Run with two test agents:
   ```
   hc-spin workdir/playground.happ --num-agents 2   # or: hc sandbox
   ```

> Note: manifests and flake were hand-scaffolded against Holochain 0.6.x
> (hdk 0.6.2 / hdi 0.7.2, verified 2026-07-11). If `hc` reports a manifest
> version mismatch, cross-check with `hc scaffold web-app` output for your
> installed toolchain and align — treat the scaffold tool as canonical.

## Versions
| Component | Version |
|---|---|
| Holochain | 0.6.x (0.6.1+) |
| hdk | 0.6.2 |
| hdi | 0.7.2 |

## Roadmap (v2)
- Phase 0: security remediation (rotate v1 exposed keys) — do first
- Phase 1: this scaffold + two-agent smoke test
- Phase 2: nodes + projects + profiles zomes real; UI migration; MVP gate = two peers share one live globe P2P
- Phase 3: communities as DNA clones + membranes; Tauri desktop ship
- Phase 4: economy (Unyt wallet/trading, hREA/offers marketplace)
- Phase 5: browser access via Holo Web Conductor
