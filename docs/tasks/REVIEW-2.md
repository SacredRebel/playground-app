# Review of the second round

Checked by the architect on 23 December 2026. **Everything below is live.**

| Repository | Version | What |
|---|---|---|
| black-mountain-spatial | `dcadb6e` | M1 follow-up, M2, M3, M4, M5 and the first part of M6 |
| lemuria-worlds | `5c1a3e4` | W3 field journal, W5 every button |
| lemuria-life | `4761fe1` | L3, L4, vision title, L5, L6 |

## What I changed

1. **Place links.** `?place=b003` opened the long technical panel. It now opens the small card, and the long one waits under More.
2. **Portals.** The ring stood in trees, so you walked into leaves. It moved 10 m east and 90 m north, to ground without trees, 129 m from the nearest road.
3. **`no-dead-links.test.ts`** did not run on Windows. Use `fileURLToPath`, not `.pathname`.

## What I checked

- Map: 138 tests pass. Opened at 1366 and 375 px, Places, card, Walk in, portals. Drawing time on Paul's PC: 40 ms from the air before and after; walking near the portals 23 ms before, 23 to 30 ms after.
- Life: 18 pages at phone size. The page text is still there. Three footer names changed. The checkout stays closed.
- Worlds: tests pass, except those that need the Oak model, which is not on Paul's PC.

## Next for you

1. **Start new branches from the new `main`** in all three repositories.
2. `duet/M6-whole-visit` got two changes after my check (`bec5b71`, `ce0f9f2`: lighter portals). They are good to have. Put them on a new branch from `main` and keep the new portal positions.
3. Then lane X, [X-marks-new-work.md](X-marks-new-work.md). X1 and X2 first.
4. Still open from W3: the small moment when you find something inside a world. Wait until `worlds/W2-one-control` is on `main`.
