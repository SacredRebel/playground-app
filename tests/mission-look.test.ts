import {describe, expect, it} from 'vitest';
import {byCategory, CATEGORY_LOOK, categoryEmoji, categoryLook, difficultyDots, trackStop, TRACK} from '../src/lib/playground/mission-look';
import seed from '../docs/missions/mission-seed.v3.json';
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

describe('mission groups', () => {
  it('names and colours every library group, no two alike', () => {
    const labels = new Map(seed.missions.map(m => [m.category, m.categoryLabel]));
    for (const c of categories) expect(CATEGORY_LOOK[c].label).toBe(labels.get(c));
    expect(new Set(Object.values(CATEGORY_LOOK).map(l => l.colour)).size).toBe(categories.length);
  });
  it('keeps every card, in the library order', () => {
    const list = [{id: 1, category: 'soil'}, {id: 2, category: 'water'}, {id: 3, category: 'soil'}];
    expect(byCategory(list)).toEqual([{category: 'soil', items: [list[0], list[2]]}, {category: 'water', items: [list[1]]}]);
    expect(categoryLook('something-new').label).toBe('something-new');
  });
});
