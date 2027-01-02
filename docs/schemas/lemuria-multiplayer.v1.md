# Lemuria sessions and presence v1 — proposal for L09

Status: implemented and tested on a disposable stack. **L09 has not acknowledged it yet.** Online rooms stay off: `community/online-acceptance.json` in lemuria-worlds is still `accepted: false`, and this work does not change that.

## Who owns what

| State | Authority | Lifetime |
|---|---|---|
| Permission to enter a room | `world_room_members`, granted by an operator | Until revoked |
| Live position, chat, blocking | `playground_world_action(p_room, p_action, p_data)` (B-11, unchanged) | 15 s presence |
| Where a player resumes | `lemuria_game_saves_v1` | Until changed |

Lemuria membership does **not** grant a room. Whether it should is an owner decision.

## New read: `lemuria_rooms_v1()`

Returns only the caller's own grants: `[{room, alias, activeElsewhere}]`. `activeElsewhere` is true when another live session of the same account is in that room, so the game can say so before joining. It never reveals another person. `parseRooms()` validates it, and `lemuria_resume_v1()` includes the same list.

## Rules for the client

1. Show a room only if it is in this list **and** the existing online gate is open.
2. Join by polling. One account has one live presence. A second session is refused until the first leaves, signs out or is silent for 15 s.
3. On sign-out: `leave`, then `await sync.close()`, then sign out.
4. Never save a room position as the resume position. Room space (x ±8, z ±7) is not destination space. Save where the player entered from.
5. Presence is never written to a save, and a save is never sent to a room.

## Needed from L09

- Agreement on rules 3 and 4, and on heading in degrees (0 = north, clockwise).
- Whether AR placement should count as a destination position. Until then, save null position and orientation from AR.
