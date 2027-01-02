// What keeps a standing person alive: a slow breath, weight that moves from one foot to the other, a blink, and now and then a
// look to one side. The breath and the blinks keep the time of the Idle movement that Lemuria Worlds uses too (4.8 seconds,
// eyes closing at 1.7 and 3.9), so the picture in My room and the 3D human move alike.
export type IdleLife = {breath: number; shift: number; lid: number; glance: number};
export const BREATH = 4.8;
const GLANCE = 9, TAU = Math.PI * 2;
const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

// breath and shift: -1 to 1. lid: 0 open, 1 closed. glance: -1 (their right) to 1 (their left), mostly 0.
// `from` starts a second person elsewhere in the same life, so two people never move as one.
export function idleLife(seconds: number, from = 0): IdleLife {
  const t = seconds + from, inBreath = ((t % BREATH) + BREATH) % BREATH;
  const lid = Math.max(...[1.7, 3.9].map(at => Math.max(0, 1 - Math.abs(inBreath - at) / .12)));
  const turn = Math.floor(t / GLANCE), g = t - turn * GLANCE;
  return {
    breath: Math.sin(inBreath / BREATH * TAU),
    shift: Math.sin(t / (BREATH * 2) * TAU),
    lid,
    glance: (turn % 2 ? -1 : 1) * ease((g - 4.5) / .7) * (1 - ease((g - 7.2) / .9)),
  };
}

// The standing pictures are 480 x 640, feet near the bottom, looking at you. Where one row of the picture goes at a moment:
// the feet stay, the hips carry the weight, the chest widens and lifts, the head follows last. In pixels of the picture.
const step = (y: number, a: number, b: number) => ease((y - a) / (b - a));
export function rowAt(y: number, life: IdleLife): {dx: number; dy: number; wide: number} {
  const legs = 1 - step(y, 330, 600), aboveWaist = 1 - step(y, 170, 330), head = 1 - step(y, 118, 150);
  const chest = Math.exp(-(((y - 205) / 58) ** 2));
  return {
    dx: life.shift * (2.6 * legs - 1.5 * aboveWaist + .7 * head) + life.glance * 1.6 * head,
    dy: -(1.1 + 1.1 * life.breath) * aboveWaist,
    wide: 1 + .011 * (1 + life.breath) * chest - .02 * Math.abs(life.glance) * head,
  };
}
