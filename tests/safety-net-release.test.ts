import {describe, expect, it} from 'vitest';
import {isStaleChunk} from '../src/lib/release-reload';

describe('isStaleChunk', () => {
  it('spots a page file from an older release', () => {
    expect(isStaleChunk(new TypeError('Failed to fetch dynamically imported module: https://x/assets/Home-abc.js'))).toBe(true);
    expect(isStaleChunk(new TypeError('Importing a module script failed.'))).toBe(true);
  });
  it('leaves real crashes alone', () => {
    expect(isStaleChunk(new Error('Cannot read properties of undefined'))).toBe(false);
  });
});
