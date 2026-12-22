# Lemuria Live, protocol 1 (`lemuria_live_v1`)

Shared worlds, presence, chat, calls and practice activities for Lemuria Worlds. **Status: offered on `platform/l64-live-rooms`. Not merged, not applied to the hosted project, and closed by its own switch.**

- Migration: `supabase/migrations/20261222030000_lemuria_live.sql`
- Acceptance: `scripts/test-local-lemuria-live.mjs` (25 groups, real accounts and sessions, loopback only)
- Client: `lemuria-worlds`, `app/src/multiplayer/live/`

## Shape
One function: `public.lemuria_live_v1(p_action text, p_data jsonb) returns jsonb`, for signed-in accounts only. It is a thin invoker over `playground_private.live_action`. Tables and helpers are not granted to anyone. The caller is always `auth.uid()` with an active session; nothing in `p_data` can name another account. Others are addressed by an id that exists only inside one world.

| Action | What it does | Who |
|---|---|---|
| `home`, `prefs`, `decline` | Friends, invitations, own worlds; display name and privacy | The account |
| `create`, `enter`, `leave`, `close` | Worlds: `invited` (10-letter code or invitation), `friends`, `public` | Host closes |
| `sync` | Sends a position; returns travellers, messages, the call and, if changed, the shared world | Members present |
| `say` | `near` (30 m), `world` or `direct`; plain text, 280 characters | Members present |
| `voice`, `signal` | Chosen voice mode; WebRTC set-up between two people who both chose to talk | Members present |
| `call`, `answer`, `hangup` | One-to-one calls; 30 s ring | Members present |
| `invite`, `befriend`, `block`, `report`, `remove` | Social and safety; reports go to `social_reports` | `remove`: host |
| `tend`, `step`, `place`, `take`, `guide` | Shared garden, activities, building, meeting point and note | Server checks where the caller stands; `take`: who placed it, or the host |

`enter` and `create` return `conn`. Every later in-world action must send it back. A second tab or device gets another `conn` and is refused unless it sends `takeover: true`, which ends the first. `rejoin: true` with the current `conn` keeps the connection and any call after a network drop.

## Limits
| What | Limit |
|---|---|
| People in a world | 24 (column allows 2 to 50) |
| Party voice | 7 (6 others) |
| Updates | At least 80 ms apart; declared travel at least 700 ms apart |
| Movement | 10 m/s plus 4 m; anything faster is pulled back |
| Quick updates | Only travellers within 250 m; everyone in a `full` update |
| Chat | 8 messages in 10 s |
| Voice set-up | 200 messages and 256 kB in 10 s, 20 kB each |
| Unanswered calls to one person | 3 in 2 minutes |
| Invitations to one person | One a minute; ten minutes after a refusal |
| Shared pieces | 80 standing, 2,000 in the history |

## What is kept
- Messages: unreadable after 10 minutes; removed by anyone's next `home` call (every 15 s in an open game), on entry, or by `live_purge()`. Voice set-up is removed after 30 s. Voice is never on the server, recorded or transcribed.
- Presence: one row per account, treated as gone after 12 s of silence (75 s when the tab is hidden).
- Shared worlds, pieces and beds: until the host's account is deleted. A closed world cannot be entered.
- Keepsakes: one per account and activity. They are practice only: no XP, token, access or physical claim.

## Operator steps (Paul)
1. Review, then apply the migration to a disposable project first and run the acceptance script.
2. Applying it opens nothing. To open or close: `update playground_private.live_switch set open = true;` (or `false`, which ends every session within one update).
3. Voice across strict networks needs a relay. Store it with `insert into playground_private.live_ice(stun, turn, secret, ttl) values (…)`. Use a coturn `static-auth-secret`; browsers only get a password that expires. Without a row, only direct connections are tried.
4. Schedule `select playground_private.live_purge();`, every five minutes. Without it, the last messages of the day stay stored, unreadable, until someone next opens the game.
5. Rollback: close the switch. To remove it entirely, drop `public.lemuria_live_v1` and the `playground_private.live_*` functions and tables. No existing table is altered.
