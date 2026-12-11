import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ThemeToggle } from './ThemeToggle';
import { Menu, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useIdentity } from '../contexts/IdentityContext';
import MenuDrawer from './MenuDrawer';

interface UniversalHeaderProps {
  showOnHomePage?: boolean;
}

const GLASS = 'pointer-events-auto border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--pg-bg)_82%,transparent)] text-[var(--pg-text)] shadow-sm backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]';

// The globe's corner buttons: on a phone the menu and the Playground pill; everywhere the account and the look.
export function UniversalHeader({ showOnHomePage = false }: UniversalHeaderProps) {
  const { profile } = useIdentity();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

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
      <div className="fixed top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-6 flex justify-between items-center gap-2 z-50 pointer-events-none">
        <div className="flex min-w-0 items-center gap-2">
          <motion.button
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary sm:hidden text-primary-foreground shadow-md pointer-events-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]"
            aria-label="Open menu"
            onClick={handleMenuClick}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <Menu className="h-5 w-5" aria-hidden/>
          </motion.button>
        </div>
        {/* From a tablet up the frame's rail is the menu, so the menu button and the pill are phone-only. */}
        <Link to="/" aria-label="Playground home" className={GLASS + ' inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold tracking-wide sm:hidden'}>Playground</Link>
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <Link to="/account" aria-label="My account" className="grid h-11 w-11 place-items-center rounded-full border bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]">{profile?.avatar_url ? <img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full" /> : <UserRound className="h-6 w-6" aria-hidden/>}</Link>
          <ThemeToggle />
        </div>
      </div>

      <MenuDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
