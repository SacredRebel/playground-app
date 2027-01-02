import {describe, expect, it} from 'vitest';
import {lastSevenDays, nextUnlock, practiceWeek} from '../src/lib/playground/today';
import {blankPractice} from '../src/lib/playground/practice';

describe('Today: real progress only', () => {
  const today = new Date(2026, 11, 23);
  it('lists the last seven local days, today last', () => {
    expect(lastSevenDays(today)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23']);
  });
  it('counts only completed check-ins inside the week', () => {
    const p = blankPractice();
    const c = (d: string, completed: boolean) => ({practice_date: d, completed, minutes: 5, reflection: ''});
    p.checkins = {'2026-12-10': c('2026-12-10', true), '2026-12-20': c('2026-12-20', true), '2026-12-22': c('2026-12-22', false), '2026-12-23': c('2026-12-23', true)};
    const w = practiceWeek(p, today);
    expect(w.count).toBe(2);
    expect(w.today).toBe(true);
  });
  it('shows nothing invented with no records', () => {
    expect(practiceWeek(blankPractice(), today)).toMatchObject({count: 0, today: false});
  });
  it('names the next rank and what it unlocks', () => {
    expect(nextUnlock(40)).toMatchObject({rank: 'Sprout', xpToGo: 60, known: true});
    expect(nextUnlock(40)?.look).toMatch(/^Sprout/);
    expect(nextUnlock(null)).toMatchObject({rank: 'Sprout', atXp: 100, known: false});
    expect(nextUnlock(20000)).toBeNull();
  });
});
