import {useEffect, useRef} from 'react';
import {Link, useLocation} from 'react-router-dom';
import type {Tab} from '../../lib/playground/navigation';

// The one row of tabs, always at the top of a page. A tab is a link; the row scrolls sideways when it has to.
export function TabRow({label, tabs, active, className = 'flex'}: {label: string; tabs: Tab[]; active: Tab | null; className?: string}) {
  const {pathname} = useLocation();
  const row = useRef<HTMLElement>(null);
  // Again once the font is in: the tabs change width, and the last one would stay under the fade.
  useEffect(() => {
    const show = () => row.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({block: 'nearest', inline: 'center'});
    show(); void document.fonts?.ready.then(show);
  }, [pathname]);
  return (
    <nav ref={row} aria-label={label + ' tabs'} className={'min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ' + className}>
      {tabs.map(t => <Link key={t.to} to={t.to} aria-current={t === active ? 'page' : undefined}
        className={'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pg-text)] ' + (t === active
          ? 'bg-[var(--pg-fill)] text-[var(--pg-on-accent)]'
          : 'text-[color-mix(in_srgb,var(--pg-text)_80%,transparent)] hover:bg-[color-mix(in_srgb,var(--pg-text)_8%,transparent)]')}>{t.label}</Link>)}
    </nav>
  );
}
