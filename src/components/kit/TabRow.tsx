import {useEffect, useId, useRef, useState, type CSSProperties} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {ChevronDown} from 'lucide-react';
import type {Tab} from '../../lib/playground/navigation';
import {foldTabs} from '../../lib/playground/tab-fold';

const pill = 'inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-4 text-sm font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pg-text)] ';
const on = 'bg-[var(--pg-fill)] text-[var(--pg-on-accent)]';
const off = 'text-[color-mix(in_srgb,var(--pg-text)_80%,transparent)] hover:bg-[color-mix(in_srgb,var(--pg-text)_8%,transparent)] active:bg-[color-mix(in_srgb,var(--pg-text)_12%,transparent)]';

// The fade at an edge of the row, only where there is more to scroll to.
const fade = (left: boolean, right: boolean): CSSProperties => {
  if (!left && !right) return {};
  const m = `linear-gradient(to right, ${left ? 'transparent, #000 2rem' : '#000'}, ${right ? '#000 calc(100% - 2.5rem), transparent' : '#000'})`;
  return {maskImage: m, WebkitMaskImage: m};
};

// The one row of tabs, always at the top of a page. A tab is a link; the chosen tab is always in full view.
// With `max` (phones) the row holds that many places at most: the last one is "More", which opens the other tabs in place, under the row.
export function TabRow({label, tabs, active, className = 'flex', max}: {label: string; tabs: Tab[]; active: Tab | null; className?: string; max?: number}) {
  const {pathname} = useLocation();
  const row = useRef<HTMLElement>(null);
  const [edge, setEdge] = useState({left: false, right: false});
  const [more, setMore] = useState(false);
  const id = useId();
  const {shown, rest} = foldTabs(tabs, active, max);
  useEffect(() => setMore(false), [pathname]);
  // Again once the font is in: the tabs change width, and the chosen one would stay under the fade.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const edges = () => setEdge({left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2});
    const show = () => { el.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({block: 'nearest', inline: 'center'}); edges(); };
    show(); void document.fonts?.ready.then(show);
    el.addEventListener('scroll', edges, {passive: true});
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(edges);
    watch?.observe(el);
    return () => { el.removeEventListener('scroll', edges); watch?.disconnect(); };
  }, [pathname, shown.length]);
  return (
    <>
      <nav ref={row} aria-label={label + ' tabs'} style={fade(edge.left, edge.right)} className={'min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ' + className}>
        {shown.map(t => <Link key={t.to} to={t.to} aria-current={t === active ? 'page' : undefined} className={pill + (t === active ? on : off)}>{t.label}</Link>)}
        {rest.length > 0 && <button type="button" aria-expanded={more} aria-controls={id} onClick={() => setMore(m => !m)} className={pill + off}>
          More<ChevronDown aria-hidden className={'h-4 w-4 transition-transform duration-150 motion-reduce:transition-none ' + (more ? 'rotate-180' : '')}/>
        </button>}
      </nav>
      {rest.length > 0 && <nav id={id} hidden={!more} aria-label={'More ' + label + ' tabs'} className="pg-in-place flex shrink-0 flex-wrap gap-1 border-b border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] px-3 py-1">
        {rest.map(t => <Link key={t.to} to={t.to} className={pill + off}>{t.label}</Link>)}
      </nav>}
    </>
  );
}
