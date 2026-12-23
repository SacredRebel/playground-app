import {describe, it, expect} from 'vitest';
import {LINE,clampLabel,placeOnline} from '../src/lib/playground/globe/labels';
describe('names on the ground come first', () => {
  const lemuria = {x: 190, y: 380, half: 55}, online = {x: 230, y: 390, half: 72};
  const clear = (y: number, names: {y: number}[]) => names.every(n => Math.abs(y - n.y) >= LINE - 0.02);
  it('leaves an online label alone when it covers nothing', () => expect(placeOnline({...online, y: 480}, [lemuria], 170, 700)).toEqual({y: 480, side: 0, dot: false}));
  it('slides it to the nearer side of Lemuria, and keeps that side as the globe turns', () => {
    expect(placeOnline(online, [lemuria], 170, 700)).toEqual({y: 380 + LINE, side: 1, dot: false});
    expect(placeOnline({...online, y: 370}, [lemuria], 170, 700, 1).side).toBe(1);
    expect(placeOnline({...online, y: 370}, [lemuria], 170, 700).side).toBe(-1);
  });
  it('clears a second name too, and takes the other side when one is off the view', () => {
    const two = [lemuria, {x: 200, y: 430, half: 50}];
    expect(clear(placeOnline(online, two, 170, 700).y, two)).toBe(true);
    expect(placeOnline(online, [lemuria], 170, 400).side).toBe(-1);
  });
  it('becomes its dot when there is no room', () => expect(placeOnline(online, [lemuria], 350, 410).dot).toBe(true));
  it('never covers a ground name, wherever the globe has turned', () => {
    for (let x = 80; x < 300; x += 7) for (let y = 200; y < 600; y += 9) {
      const p = placeOnline({x, y, half: 72}, [lemuria], 170, 700);
      if (!p.dot && Math.abs(x - lemuria.x) < 72 + 55) expect(Math.abs(p.y - lemuria.y)).toBeGreaterThanOrEqual(LINE - 0.02);
    }
  });
});
describe('ring labels stay on screen', () => {
  it('leaves a label alone in the middle and stops it at both edges', () => {
    expect(clampLabel(180, 70, 375)).toBe(180);
    expect(clampLabel(-20, 70, 375)).toBe(78);
    expect(clampLabel(400, 70, 375)).toBe(297);
  });
  it('centres a label wider than the view', () => expect(clampLabel(10, 200, 375)).toBe(187.5));
});
