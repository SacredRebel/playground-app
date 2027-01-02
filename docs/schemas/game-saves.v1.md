# Lemuria game saves v1

Account-owned play state for Lemuria. Practice only: no XP, badge, token or verified contribution comes from it, and no other table reads it.

- **Database:** `supabase/migrations/20261222020000_lemuria_game_saves.sql`
- **Typed client:** `src/lib/playground/game-save.ts` (no imports; Worlds copies it unchanged)
- **Tests:** `tests/game-save.test.ts`, `scripts/test-local-game-saves.mjs`, `scripts/test-local-resume-browser.mjs`

## What is saved

| Field | Content |
|---|---|
| `destination` | One of the six Start Game destinations |
| `world` | A gallery world id, or null |
| `position`, `orientation` | Metres in the destination's own space; heading 0–360° (0 = north, clockwise) and pitch. Both null means the arrival point |
| `progress.places` | Architectural discoveries: rooms found per place |
| `progress.activities` | Educational activities: round and attempts |
| `progress.garden`, `progress.stewardship`, `progress.journey` | Regenerative practice missions and journey milestones |

Real missions stay in `mission_instances` and `verified_contributions`. `lemuria_resume_v1` reports only their counts. Character and profile stay in `higher_selves` and `profiles`; resume returns the existing portable card.

## Calls (signed-in only)

| RPC | Use |
|---|---|
| `lemuria_resume_v1()` | Everything after sign-in: name, membership, character, saves, mission counts, rooms |
| `lemuria_save_game_v1(p_owner, p_slot, p_write, p_expected, p_save, p_device)` | Save to `auto` or `manual-1` … `manual-3` |
| `lemuria_restore_game_v1(…, p_revision, …)` | Return to a recovery point, as a new revision |
| `lemuria_clear_game_v1(…)` | Start over; also deletes that slot's recovery points |

Recovery points are readable in `lemuria_game_save_history_v1` (own rows, at most 10 per slot: every replaced manual save; autosaves at most every five minutes, plus each change of device).

## Rules

1. **Conflicts write nothing.** `p_expected` is the revision last read (-1 for an empty slot). A mismatch answers `status: "conflict"` with the current save.
2. **Retries are safe.** Reuse `p_write` when an answer is lost. The same id never saves twice.
3. **The account is checked twice.** `p_owner` must equal the signed-in account, so a write queued before an account switch is refused.
4. **Limits.** 32 KiB per save; 30 writes a minute per account (HTTP 429, `PT429`).
5. **Errors.** `42501` signed out or wrong account; `22023` malformed; `PT429` slow down.

## Engine

```ts
const sync = createGameSync({owner, rpc: (n, a) => supabase.rpc(n, a), storage: localStorage,
  deviceId: deviceId(localStorage), currentUser, onStatus, onMerged});
const resume = await sync.open();   // finishes an interrupted write, then loads the account
sync.update(save);                  // autosave: on the device at once, on the account after 4 s of quiet (30 s at most)
await sync.saveTo('manual-1', save, shownRevision);  // Save button; a conflict comes back for the player to decide
await sync.close();                 // before sign-out; false means the device still holds unsaved play
```

- Call `flush()` when the page is hidden. The device journal finishes anything cut off on the next `open()`.
- When another device saved meanwhile, progress is combined and this device keeps its own position. Progress only goes down through `startOver()` or `restore()`.
- `progressFromDevice()` turns the existing Worlds keys (`playground:sanctuary-campaign:v1`, `playground:place-progress:v1`, `lemuria:village-stewardship:v1`) into a first account save. Read only the signed-in account's own scope. Offer guest progress as a choice; never import it silently.
- `parseResume()` passes `character` through; validate it with `parsePortableCard()`.
