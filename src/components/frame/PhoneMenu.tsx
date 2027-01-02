import type {MouseEvent} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {UserRound} from 'lucide-react';
import {FINANCE_PAGES} from '../../lib/flags';
import {useIdentity} from '../../contexts/IdentityContext';
import {HELP, menu} from '../../lib/playground/navigation';
import {InPlace} from '../kit/InPlace';
import {Glyph} from '../theme/Glyph';
import {ThemeToggle} from '../ThemeToggle';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pg-accent)]';
const tile = 'flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-center active:bg-[color-mix(in_srgb,var(--pg-text)_12%,transparent)] ' + ring;
const wide = 'inline-flex min-h-11 items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] px-4 text-sm font-medium ' + ring;

// The phone's menu: every page as a small icon with its name, one group per place. It opens in the page, in the space above
// the bottom bar, so nothing of the page or the globe lies over it. The X stands where the menu button was; the phone's
// back button closes it too. A link takes the place of the menu's own history entry, so Back returns to the page before.
export function PhoneMenu({onClose}: {onClose(): void}) {
  const {role} = useIdentity();
  const {pathname} = useLocation();
  // The page you are on needs no new visit: the menu just closes.
  const go = (to: string) => (e: MouseEvent) => { if (to === pathname) e.preventDefault(); onClose(); };
  return (
    <InPlace label="Menu" closeLabel="Close menu" onClose={onClose} closeClassName="right-4 top-1 bg-[var(--pg-fill)] text-[var(--pg-on-accent)]"
      className="pg-in-place absolute inset-0 z-[60] flex flex-col bg-[radial-gradient(ellipse_at_0%_0%,var(--pg-glow),var(--pg-card)_55%,var(--pg-bg))] text-[var(--pg-text)] sm:hidden">
      <div className="flex h-[52px] shrink-0 items-center border-b border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] px-4 pr-16">
        <h2 className="pg-heading text-xl text-[var(--pg-accent)]">Playground</h2>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-5 pt-2">
        {menu(role, FINANCE_PAGES).map(g => (
          <nav key={g.id} aria-label={g.label + ' pages'}>
            <h3 className="flex items-center gap-2 px-2 py-1 text-sm font-semibold text-[var(--pg-accent)]"><span aria-hidden><Glyph e={g.emoji}/></span>{g.label}</h3>
            <ul className="grid grid-cols-3 gap-1">
              {g.items.map(i => { const here = pathname === i.path; return (
                <li key={i.path}><Link replace to={i.path} title={i.detail} onClick={go(i.path)} aria-current={here ? 'page' : undefined}
                  className={tile + (here ? ' bg-[color-mix(in_srgb,var(--pg-accent)_14%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)]' : ' bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)]')}>
                  <span aria-hidden className="text-xl leading-none text-[var(--pg-accent)]"><Glyph e={i.emoji}/></span>
                  <span className="text-xs font-medium leading-tight">{i.label}</span><span className="sr-only">{i.detail}</span>
                </Link></li>); })}
            </ul>
          </nav>
        ))}
        <div className="flex flex-wrap items-center gap-2 px-1 pt-2">
          <Link replace to={HELP.path} onClick={go(HELP.path)} className={wide}><span aria-hidden><Glyph e={HELP.emoji}/></span>{HELP.detail}</Link>
          <Link replace to="/account" onClick={go('/account')} className={wide}><UserRound className="h-4 w-4" aria-hidden/>My account</Link>
          <ThemeToggle/>
        </div>
      </div>
    </InPlace>
  );
}
