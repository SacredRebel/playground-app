import {describe, expect, it} from 'vitest';
import {foldTabs} from '../src/lib/playground/tab-fold';
import {PLACES} from '../src/lib/playground/navigation';

const you = PLACES.find(p => p.id === 'me')!.tabs;

describe('phone tab row: five places at most', () => {
  it('keeps short rows whole', () => {
    const missions = PLACES.find(p => p.id === 'missions')!.tabs;
    expect(foldTabs(missions, missions[4], 5)).toEqual({shown: missions, rest: []});
  });
  it('shows four tabs and More for You, every tab still reachable', () => {
    const {shown, rest} = foldTabs(you, you[0], 5);
    expect(shown.map(t => t.label)).toEqual(['Overview', 'My room', 'Character', 'Higher Self']);
    expect([...shown, ...rest]).toHaveLength(you.length);
    expect(new Set([...shown, ...rest]).size).toBe(you.length);
  });
  it('always shows the chosen tab, even one that would sit under More', () => {
    const settings = you.find(t => t.label === 'Settings')!;
    const {shown, rest} = foldTabs(you, settings, 5);
    expect(shown).toHaveLength(4);
    expect(shown).toContain(settings);
    expect(rest).not.toContain(settings);
    expect(shown.length + rest.length).toBe(you.length);
  });
  it('without a limit shows everything (wide screens)', () => {
    expect(foldTabs(you, null).shown).toBe(you);
  });
});
