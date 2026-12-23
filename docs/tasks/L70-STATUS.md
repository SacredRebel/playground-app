# L70: where Mark's 15 missions stand

Checked 23 December 2026 by the architect. This is the integration ledger. Update it when something changes.

**Order:** a working player journey first, new features later. That is Mark's own rule in the brief.

## The missions

| # | Mission | Where it stands | Next step |
|---|---|---|---|
| 1 | Recover all L59 to L69 branches | Done. The open branches are listed below. | Keep the list current |
| 2 | Exact baselines | Done. See "Versions" below. | |
| 3 | Coordinate through issue 33 | Mark's side posts there. Our status is not posted yet. | Paul says when |
| 4 | One owner per file | Written in START-HERE.md | |
| 5 | Accounts, login, saves | The sign-in page opens and offers an email link and Google. Signing in with a real account was **not tested**. | Paul adds the Worlds address in Supabase, then signs in once |
| 6 | The "undefined x" crash | **Most likely found.** The game did not crash in our runs on the live site. After a Detail change the scene restarts, and the position is missing for a moment. The test could read it in that moment. The test now waits (`worlds/green-checks`). The full test has not passed again yet, and one older report came from another test. | Publish, then watch GitHub's checks |
| 7 | One world registry | Partly. Worlds has one building register, and the map takes its buildings from the Worlds models. Life and Playground still keep their own lists. | Task M5 |
| 8 | Original buildings and interiors | 107 buildings stand on the live map and link to their rooms. | 42 sites need a model, 26 models need a place |
| 9 | One asset format | GLB, with a near and a far version and a register. A shared, versioned world state does not exist yet. | After the journey works |
| 10 | Compare with Unreal | Not started. Needs a computer with a graphics card; Paul's has none. | Paul and Mark decide who and where |
| 11 | Shared world pipeline | Partly. The map and Worlds use the same models. | After 7 and 9 |
| 12 | Multiplayer, voice, text | Built and tested with test accounts, but **switched off**. It needs a database change. | Paul's own yes |
| 13 | Settings per device | Low, Automatic and High exist in Living Earth. Not measured on real phones or headsets. | Real device test |
| 14 | Two real players, whole journey | Not done. | Paul and Mark together, after 5 and 12 |
| 15 | Release and the 12 gates | Not done. No gate counts as passed because of this list. | Last |

## Versions on main

| Repository | Version | Live |
|---|---|---|
| lemuria-worlds | `605902b` | yes |
| black-mountain-spatial | `25ac8ed` | yes |
| playground-app | app `5a00991`, documents newer | yes |
| lemuria-life | `2b688a9` | yes |

To go back: publish the version before. Nothing was force-pushed, and nothing of Mark's was deleted.

## Waiting for a check or a yes

| Branch | What | State |
|---|---|---|
| `worlds/green-checks` | repaired test and building register | ready |
| `map/signature-110` | Mark's Signature Estate 1.1.0 | joins cleanly, 121 map tests pass |
| `duet/M1-one-map-screen` | clean game screen for the map | joins cleanly, needs a look in a real browser |
| `duet/P1` to `P8` | Playground pages | join cleanly one by one; P7 and P8 meet in one line of World Builder |
| `duet/L1-page-pattern` | lemuria.life page pattern | needs a check |
| `worlds/W2-one-control` | one set of controls in all worlds | not finished |

## Not merged, on purpose

| Branch | Why |
|---|---|
| `l67/architectural-engine`, `l67/creations-output`, `worlds/L67-creations` | Crescent Weaving House is still in review. A named person must approve it first. |
| `eternal/sprint` | Planned for 12 to 19 January 2027 |
| `worlds/L65-XR-immersive` | Mark's side says nothing is left to take from it |
| `codex/l63-08-production` | Blender tools and checks, nothing to see on the sites. Not reviewed yet. |
| `worlds/L66-resort` | One line for GitHub's checks |
| Temple of the White Buffalo, Indigenous Wisdom Center | Held until there is written cultural permission |
| Signature Estate 1.2.0 (L69-B) | Announced in issue 33, but no branch with that name was online when checked |

## Known problems

- GitHub's checks for Worlds have been red for several versions. One cause is fixed on `worlds/green-checks`. Two more failed on the version before: walking with the keyboard in the village, and leaving a page while a permission question is open. They are not explained yet.
- `lemuria-life` checks on GitHub stop because of a payment or spending limit, according to Mark's L68 handoff.
- Not tested: a real phone, a headset, two people talking.
