import {localPracticeDate, type DevicePractice} from './practice';
import {cosmetics, nextRank, thresholds} from './ranks';

// The Today screen's small game layer, from real records only: practice days this week and the next thing that unlocks.

// The last seven local days, today last.
export function lastSevenDays(today = new Date()) {
  return Array.from({length: 7}, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
    return localPracticeDate(d);
  });
}

// Practice days completed in the last seven days, and whether today is done. Only completed check-ins count.
export function practiceWeek(practice: DevicePractice, today = new Date()) {
  const days = lastSevenDays(today);
  const done = days.map(d => Boolean(practice.checkins[d]?.completed));
  return {done, count: done.filter(Boolean).length, today: done[6]};
}

// The next rank and what it unlocks, from verified XP (null: no verified record loaded, so the first rank step is shown as a rule).
export function nextUnlock(verifiedXp: number | null) {
  const xp = verifiedXp ?? 0;
  const next = nextRank(xp);
  if (!next) return null;
  const look = cosmetics[thresholds.findIndex(t => t.rank === next.rank)];
  return {rank: next.rank, look, xpToGo: next.xp - xp, atXp: next.xp, known: verifiedXp !== null};
}
