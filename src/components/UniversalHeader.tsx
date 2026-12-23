import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ThemeToggle } from './ThemeToggle';
import { ArrowLeft, Home, Menu, UserRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { communityName } from '../data/communities';
import { useIdentity } from '../contexts/IdentityContext';
import MenuDrawer from './MenuDrawer';
import { TabRow } from './kit/TabRow';
import { placeOf, tabsOf } from '../lib/playground/navigation';
import { FINANCE_PAGES } from '../lib/flags';

interface UniversalHeaderProps {
  showOnHomePage?: boolean;
}

const GLASS = 'pointer-events-auto border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--pg-bg)_82%,transparent)] text-[var(--pg-text)] shadow-sm backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]';

// The globe's corner buttons: on a phone the menu and the Playground pill; everywhere the account and the look.
export function UniversalHeader({ showOnHomePage = false }: UniversalHeaderProps) {
  const { profile } = useIdentity();
  const [menuOpen, setMenuOpen] = useState(false);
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

  const handleMenuClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen(true);
  };

  return (
    <>
      <div className="pg-clear-panel fixed top-4 left-4 right-4  flex justify-between items-center gap-2 z-50 pointer-events-none">
        <div className="flex min-w-0 items-center gap-2">
          <motion.button
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary sm:hidden text-primary-foreground shadow-md pointer-events-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]"
            aria-label="Open menu"
            onClick={handleMenuClick}
            whileTap={{ scale: 0.97 }}
          >
            <Menu className="h-5 w-5" aria-hidden/>
          </motion.button>
          <Link to="/home" aria-label="Return to my home" className={GLASS + ' grid h-11 w-11 shrink-0 place-items-center rounded-full'}><Home className="h-5 w-5" aria-hidden/></Link>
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
        {crumbs.length === 0 && <Link to="/" aria-label="Playground home" className={GLASS + ' inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-3 text-sm font-semibold tracking-wide min-[360px]:px-4 sm:hidden'}><span aria-hidden className="min-[360px]:hidden">✦</span><span aria-hidden className="hidden min-[360px]:inline">Playground</span></Link>}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2 sm:hidden">
          <Link to="/account" aria-label="My account" className="grid h-11 w-11 place-items-center rounded-full border bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]">{profile?.avatar_url ? <img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full" /> : <UserRound className="h-6 w-6" aria-hidden/>}</Link>
          <ThemeToggle />
        </div>
      </div>

      <MenuDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
