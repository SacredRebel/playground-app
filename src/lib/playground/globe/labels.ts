// The middle of a label of half-width `half`, kept so the whole label stays inside a view of `width` pixels.
export const clampLabel = (x: number, half: number, width: number, gap = 8) =>
  half * 2 + gap * 2 >= width ? width / 2 : Math.min(Math.max(x, half + gap), width - half - gap);

// Names of places on the ground come first. An online community's label that would cover one slides just above or
// below it (it keeps the side it took, so it does not jump about); with no room near, it shrinks to its dot.
export type Name = { x: number; y: number; half: number };
export const LINE = 44, GAP = 16, REACH = 100; // px: one tap target high, air between two names, farthest slide
export function placeOnline(label: Name, names: Name[], top: number, bottom: number, side: -1 | 0 | 1 = 0): { y: number; side: -1 | 0 | 1; dot: boolean } {
  const hit = (y: number) => names.filter(n => Math.abs(label.x - n.x) < label.half + n.half + GAP && Math.abs(y - n.y) < LINE - 0.01);
  const first = hit(label.y);
  if (!first.length) return { y: label.y, side: 0, dot: false };
  const start = side || (label.y >= first[0].y ? 1 : -1);
  for (const s of [start, -start] as (-1 | 1)[]) {
    let y = label.y;
    for (let on = first; on.length; on = hit(y)) y = s > 0 ? Math.max(...on.map(n => n.y)) + LINE : Math.min(...on.map(n => n.y)) - LINE;
    if (Math.abs(y - label.y) <= REACH && y >= top && y <= bottom) return { y, side: s, dot: false };
  }
  return { y: label.y, side: 0, dot: true };
}
