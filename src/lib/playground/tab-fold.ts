import type {Tab} from './navigation';

// The tabs a row shows when it may hold only `max` places (the last place is "More"):
// the first ones, and the chosen tab always among them. The rest open under "More".
export function foldTabs(tabs: Tab[], active: Tab | null, max?: number) {
  if (!max || tabs.length <= max) return {shown: tabs, rest: [] as Tab[]};
  const keep = max - 1;
  const at = active ? tabs.indexOf(active) : -1;
  const shown = at < 0 || at < keep ? tabs.slice(0, keep) : [...tabs.slice(0, keep - 1), tabs[at]];
  return {shown, rest: tabs.filter(t => !shown.includes(t))};
}
