import {describe, it, expect} from 'vitest';
import {reviewLayout, missionPlan, designScore, kindMissions} from '../src/lib/playground/community-systems';
import {worldTemplates} from '../src/lib/playground/world-templates';
import {kinds, type Draft, type Piece} from '../src/lib/playground/world-builder';
import catalog from '../docs/missions/mission-seed.v3.json';

const p = (id: string, kind: Piece['kind'], x: number, z: number, scale = 1): Piece => ({id, kind, x, z, rotation: 0, scale});
const d = (pieces: Piece[]): Draft => ({version: 1, status: 'concept_only', name: 'Test', pieces});
const pass = (layout: Draft, id: string) => reviewLayout(layout).find((c) => c.id === id)!.pass;

describe('community design review', () => {
  it('passes a well-connected small community', () => {
    const good = d([p('learn', 'learning', 0, 0), p('g', 'garden', -6, 0), p('w', 'water', -6, 7), p('h1', 'home', -12, -6), p('h2', 'home', 0, -8)]);
    const checks = reviewLayout(good);
    expect(checks.filter((c) => !c.pass)).toEqual([]);
    expect(designScore(checks)).toEqual({passed: 6, total: 6});
  });

  it('flags missing food, water, learning and gathering', () => {
    const bare = d([p('h1', 'home', -10, -10), p('h2', 'home', 10, 10)]);
    for (const id of ['food', 'water', 'learning', 'gathering']) expect(pass(bare, id)).toBe(false);
  });

  it('flags distant homes and dry gardens', () => {
    expect(pass(d([p('g', 'garden', -14, -14), p('h', 'home', 14, 14), p('w', 'water', -12, -10)]), 'food')).toBe(false);
    expect(pass(d([p('g', 'garden', -14, -14), p('w', 'water', 14, 14)]), 'water')).toBe(false);
  });

  it('flags overlapping pieces with no room for a path', () => {
    expect(pass(d([p('a', 'garden', 0, 0), p('b', 'home', 3, 0)]), 'paths')).toBe(false);
    expect(pass(d([p('a', 'garden', 0, 0), p('b', 'home', 6, 0)]), 'paths')).toBe(true);
  });

  it('reviews every shipped template without errors', () => {
    for (const t of worldTemplates) expect(reviewLayout(t.layout as Draft)).toHaveLength(6);
  });

  it('links every piece type to existing draft catalog missions', () => {
    for (const k of kinds) for (const id of kindMissions[k]) expect(catalog.missions.some((m) => m.id === id && m.status === 'draft')).toBe(true);
    const plan = missionPlan(worldTemplates.find((t) => t.id === 'village')!.layout as Draft);
    expect(plan.map((x) => x.kind).sort()).toEqual(['garden', 'home', 'learning', 'water']);
    expect(plan.find((x) => x.kind === 'home')!.pieces).toBe(4);
    expect(plan.every((x) => x.missions.every((m) => m.status === 'draft'))).toBe(true);
  });

  it('rejects invalid layouts', () => {
    expect(() => reviewLayout({version: 1, status: 'concept_only', name: '', pieces: []})).toThrow();
  });
});
