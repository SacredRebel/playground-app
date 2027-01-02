import { useId, useMemo, useState } from 'react';
import { useNarrow } from '../../hooks/useNarrow';
import { Search } from 'lucide-react';
import type { Node } from '../../hooks/useNodes';

export type GlobeFilter = 'all' | 'verified' | 'concept' | 'listed' | 'online' | 'mine';
export const REGIONS: [string, string][] = [['all', 'All regions'], ['north-america', 'North America'], ['south-america', 'South America'], ['europe', 'Europe'], ['africa', 'Africa'], ['asia', 'Asia'], ['oceania', 'Oceania']];

export function matchesFilter(n: Node, filter: GlobeFilter, mine: Set<string>) {
  if (filter === 'verified') return n.status === 'verified';
  if (filter === 'concept') return !n.listed && !n.online && (n.status === 'concept' || n.status === 'proposal');
  if (filter === 'online') return Boolean(n.online);
  if (filter === 'listed') return Boolean(n.listed);
  if (filter === 'mine') return mine.has(n.id);
  return true;
}

const PILLS: [GlobeFilter, string][] = [['all', 'All'], ['verified', 'Verified'], ['concept', 'Concept'], ['listed', 'Listed'], ['online', 'Online'], ['mine', 'My communities']];
const GLASS = 'border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--pg-bg)_86%,transparent)] text-[var(--pg-text)]';

interface Props {
  nodes: Node[]; filter: GlobeFilter; region: string; mine: Set<string>; signedIn: boolean;
  onFilter(f: GlobeFilter): void; onRegion(r: string): void; onPick(id: string): void;
}

export function GlobeFilters({ nodes, filter, region, mine, signedIn, onFilter, onRegion, onPick }: Props) {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false), [active, setActive] = useState(0);
  const listId = useId();
  const narrow = useNarrow();
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? nodes.filter(n => n.name.toLowerCase().includes(t) || n.region.replace('-', ' ').includes(t)).slice(0, 8) : [];
  }, [q, nodes]);
  const count = (f: GlobeFilter) => nodes.filter(n => matchesFilter(n, f, mine)).length;
  const pick = (n: Node) => { setQ(n.name); setOpen(false); onPick(n.id); };

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-[780px] space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute z-10 left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pg-accent)]" aria-hidden />
          <input type="search" role="combobox" aria-label="Search communities" aria-expanded={open && results.length > 0} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
            value={q} placeholder={narrow ? 'Find a community' : 'Find a community or region'}
            onChange={e => { setQ(e.target.value); setOpen(true); setActive(0); }}
            onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, results.length - 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
              else if (e.key === 'Enter' && results[active]) { e.preventDefault(); pick(results[active]); }
              else if (e.key === 'Escape') setOpen(false);
            }}
            className={GLASS + ' h-11 w-full rounded-full pl-9 pr-4 text-sm placeholder:text-[color-mix(in_srgb,var(--pg-text)_55%,transparent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]'} />
          {open && results.length > 0 && (
            <ul id={listId} role="listbox" aria-label="Matching communities" className={GLASS + ' absolute left-0 right-0 top-12 z-30 max-h-72 overflow-auto rounded-3xl p-1.5 shadow-xl'}>
              {results.map((n, i) => (
                <li key={n.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}
                  onMouseDown={e => { e.preventDefault(); pick(n); }} onMouseEnter={() => setActive(i)}
                  className={'flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2 text-sm ' + (i === active ? 'bg-[color-mix(in_srgb,var(--pg-accent)_22%,transparent)]' : '')}>
                  <span className="truncate font-medium">{n.name}</span>
                  <span className="shrink-0 text-xs opacity-70">{n.listed ? 'listed' : n.online ? 'online' : n.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <select aria-label="Region" value={region} onChange={e => onRegion(e.target.value)}
          className={GLASS + ' h-11 max-sm:w-[8.5rem] rounded-full px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]'}>
          {REGIONS.map(([v, l]) => <option key={v} value={v} className="bg-[var(--pg-card)]">{l}</option>)}
        </select>
      </div>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Show communities">
        {PILLS.map(([f, label]) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => onFilter(f)}
            className={'inline-flex min-h-11 shrink-0 items-center rounded-full px-3.5 text-sm transition-colors ' + (filter === f ? 'bg-[var(--pg-fill)] text-[var(--pg-on-accent)] shadow-[0_0_18px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)]' : GLASS + ' hover:border-[var(--pg-accent)]')}>
            {label}{f !== 'mine' || signedIn ? <span className="ml-1.5 text-xs opacity-75">{count(f)}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
