import {describe, expect, it} from 'vitest';
import {blankPractice, practiceDays} from '../src/lib/playground/practice';

describe('practice week view', () => {
  it('shows the last seven days, today last, done only when completed', () => {
    const p = blankPractice();
    p.checkins['2026-12-23'] = {practice_date: '2026-12-23', completed: true, minutes: 10, reflection: ''};
    p.checkins['2026-12-21'] = {practice_date: '2026-12-21', completed: false, minutes: 0, reflection: ''};
    const days = practiceDays(p, new Date(2026, 11, 23));
    expect(days).toHaveLength(7);
    expect(days[0].date).toBe('2026-12-17');
    expect(days[6]).toMatchObject({date: '2026-12-23', done: true});
    expect(days.filter(d => d.done)).toHaveLength(1);
  });
});
