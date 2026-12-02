
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ThemeToggle } from './ThemeToggle';
import { Link } from 'react-router-dom';
import { useIdentity } from '../contexts/IdentityContext';
import MenuDrawer from './MenuDrawer';

interface UniversalHeaderProps {
  showOnHomePage?: boolean;
}

export function UniversalHeader({ showOnHomePage = false }: UniversalHeaderProps) {
  const { profile } = useIdentity();
  const [menuOpen, setMenuOpen] = useState(false);

  // Don't show on home page unless explicitly requested
  if (!showOnHomePage && window.location.pathname === '/') {
    return null;
  }

  const handleMenuClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen(true);
  };

  return (
    <>
      <div className="fixed top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-6 flex justify-between items-center z-50 pointer-events-none">
        <motion.button
          className="p-3 rounded-full bg-primary text-white shadow-md pointer-events-auto"
          aria-label="Open menu"
          onClick={handleMenuClick}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          ☰
        </motion.button>
        <div className="pointer-events-auto flex items-center gap-2">
          <Link to="/account" aria-label="My account" className="rounded-full border bg-background p-2">{profile?.avatar_url ? <img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full" /> : "Me"}</Link>
          <ThemeToggle />
        </div>
      </div>
      
      <MenuDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
