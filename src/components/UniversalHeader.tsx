import { ThemeToggle } from './ThemeToggle';
import { ArrowLeft, Home, Menu, UserRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SeedOfLife } from './kit/Status';
import { communityName } from '../data/communities';
import { useIdentity } from '../contexts/IdentityContext';
import { useOpenMenu } from './frame/AppFrame';
import { TabRow } from './kit/TabRow';
import { placeOf, tabsOf } from '../lib/playground/navigation';
import { FINANCE_PAGES } from '../lib/flags';

interface UniversalHeaderProps {
  showOnHomePage?: boolean;
}

const GLASS = 'pointer-events-auto border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--pg-bg)_82%,transparent)] text-[var(--pg-text)] shadow-sm backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]';

// The globe's corner buttons: on a phone the menu (always the last on the right) and the Playground pill; the account and the look.
export function UniversalHeader({ showOnHomePage = false }: UniversalHeaderProps) {
  const { profile } = useIdentity();
  const openMenu = useOpenMenu();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { place, tab } = placeOf(pathname);
  // On a community's map: Back and where you are (Playground › Explore › Communities › Lemuria), as before the frame.
  const node = pathname.match(/^\/node\/([^/]+)/)?.[1];
  const crumbs = node ? [{ to: '/', label: 'Playground' }, { to: '/explore', label: 'Explore' }, { to: '/communities', label: 'Communities' }, { to: pathname, label: communityName(decodeURIComponent(node)) }] : [];
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/communities'));

  // Don't show on home page unless explicitly requested
  if (!showOnHomePage && pathname === '/') {
    return null;
  }

  return (
    <>
      <div className="pg-clear-panel fixed top-4 left-4 right-4  flex justify-between items-center gap-2 z-50 pointer-events-none">
        <div className="flex min-w-0 items-center gap-2">
          <Link to="/home" aria-label="Return to my home" className={GLASS + ' h-11 w-11 shrink-0 place-items-center rounded-full ' + (node ? 'hidden sm:grid' : 'grid')}><Home className="h-5 w-5" aria-hidden/></Link>
          {/* The globe has no title row, so its tabs stand up here (on a phone they are in the menu sheet). */}
          {crumbs.length === 0 && place && <TabRow label={place.label} tabs={tabsOf(place, FINANCE_PAGES)} active={tab} className={GLASS + ' hidden rounded-full sm:flex'} />}
          {crumbs.length > 0 && <button type="button" onClick={back} aria-label="Back" className={GLASS + ' grid h-11 w-11 shrink-0 place-items-center rounded-full'}><ArrowLeft className="h-5 w-5" aria-hidden/></button>}
          {crumbs.length > 0 && <nav aria-label="Breadcrumb" className={GLASS + ' min-w-0 rounded-full px-2'}>
            <ol className="flex min-h-11 items-center text-sm">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                // Phones show where you are; Back is the step above. Wider screens show the whole path.
                return <li key={c.to + i} className={'min-w-0 items-center ' + (last ? 'flex' : 'hidden sm:flex')}>
                  {i > 0 && <span aria-hidden className={'px-1 text-[color-mix(in_srgb,var(--pg-accent)_70%,transparent)] ' + (last ? 'hidden sm:inline' : '')}>›</span>}
                  {last ? <span aria-current="page" className="truncate px-1.5 font-semibold">{c.label}</span>
                    : <Link to={c.to} className="inline-flex min-h-11 items-center truncate rounded-full px-1.5 hover:underline">{c.label}</Link>}
                </li>;
              })}
            </ol>
          </nav>}
        </div>
        {/* From a tablet up the frame's rail is the menu, so the menu button and the pill are phone-only. */}
        {/* Under 360 px the word would cover the Home button, so the pill keeps only the star there. */}
        {crumbs.length === 0 && <Link to="/" aria-label="Playground home" className={GLASS + ' inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-3 text-sm font-semibold tracking-wide min-[360px]:px-4 sm:hidden'}><SeedOfLife className="h-6 w-6 min-[360px]:hidden"/><span aria-hidden className="hidden min-[360px]:inline">Playground</span></Link>}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2 sm:hidden">
          {/* On a community's card the row keeps Back, the name and the menu; account and look are in the menu there. */}
          {!node && <><Link to="/account" aria-label="My account" className="grid h-11 w-11 place-items-center rounded-full border bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]">{profile?.avatar_url ? <img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full" /> : <UserRound className="h-6 w-6" aria-hidden/>}</Link>
          <ThemeToggle className={GLASS} /></>}
          <button type="button" aria-label="Open menu" onClick={openMenu}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--pg-fill)] text-[var(--pg-on-accent)] shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]"><Menu className="h-5 w-5" aria-hidden/></button>
        </div>
      </div>
    </>
  );
}
