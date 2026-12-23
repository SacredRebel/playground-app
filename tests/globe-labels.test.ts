import {describe, it, expect} from 'vitest';
import {clampLabel} from '../src/lib/playground/globe/labels';
describe('ring labels stay on screen', () => {
  it('leaves a label alone in the middle and stops it at both edges', () => {
    expect(clampLabel(180, 70, 375)).toBe(180);
    expect(clampLabel(-20, 70, 375)).toBe(78);
    expect(clampLabel(400, 70, 375)).toBe(297);
  });
  it('centres a label wider than the view', () => expect(clampLabel(10, 200, 375)).toBe(187.5));
});
