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
