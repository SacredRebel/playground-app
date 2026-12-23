// The middle of a label of half-width `half`, kept so the whole label stays inside a view of `width` pixels.
export const clampLabel = (x: number, half: number, width: number, gap = 8) =>
  half * 2 + gap * 2 >= width ? width / 2 : Math.min(Math.max(x, half + gap), width - half - gap);
