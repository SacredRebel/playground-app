import {describe, expect, it} from 'vitest';
import {categoryEmoji, difficultyDots, trackStop, TRACK} from '../src/lib/playground/mission-look';
import {categories} from '../src/lib/playground/adapter';

describe('mission board and track', () => {
  it('draws every library category', () => {
    for (const c of categories) expect(categoryEmoji(c)).not.toBe('🌱');
  });
  it('shows difficulty as dots', () => {
    expect(['beginner', 'intermediate', 'advanced'].map(difficultyDots)).toEqual([1, 2, 3]);
  });
  it('puts every state on one of four stops, or off the track', () => {
    expect(TRACK).toHaveLength(4);
    expect(trackStop('accepted')).toBe(0);
    expect(trackStop('needs_changes')).toBe(1);
    expect(trackStop('under_review')).toBe(2);
    expect(trackStop('verified')).toBe(3);
    expect(trackStop('rejected')).toBe(3);
    expect(trackStop('cancelled')).toBeNull();
    expect(trackStop('expired')).toBeNull();
  });
});
