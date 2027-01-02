// When the globe turns on its own: never while someone is touching it or zoomed in.
// It waits IDLE_MS after the last touch, drag, wheel or pinch, then eases back in over RAMP_MS.
export const IDLE_MS = 20000, RAMP_MS = 4000;
export type TurnInput = { enabled: boolean; still: boolean; idleMs: number; distance: number; restDistance: number };
// 0 = stand still, 1 = the chosen speed.
export function turnFactor({ enabled, still, idleMs, distance, restDistance }: TurnInput) {
  if (!enabled || still || idleMs < IDLE_MS) return 0;
  if (restDistance > 0 && distance < restDistance * 0.97) return 0; // zoomed in: stay put
  return Math.min(1, (idleMs - IDLE_MS) / RAMP_MS);
}

// The opening: the globe comes in from a little farther out, turned a little away, and settles into its slow turn.
export const OPENING = { seconds: 4, turn: 0.6, away: 0.18 };
// How much of the opening is still to come at `t` seconds: 1 at the start, 0 from the end on.
export const openingLeft = (t: number) => (1 - Math.min(1, Math.max(0, t / OPENING.seconds))) ** 3;
