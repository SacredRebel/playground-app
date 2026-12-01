
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ThemeToggle } from './ThemeToggle';
import MenuDrawer from './MenuDrawer';

interface UniversalHeaderProps {
  showOnHomePage?: boolean;
}

export function UniversalHeader({ showOnHomePage = false }: UniversalHeaderProps) {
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
      <div className="fixed top-6 left-6 right-6 flex justify-between items-center z-50 pointer-events-none">
        <motion.button
          className="p-3 rounded-full bg-primary text-white shadow-md pointer-events-auto"
          onClick={handleMenuClick}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          ☰
        </motion.button>
        <div className="pointer-events-auto">
          <ThemeToggle />
        </div>
      </div>
      
      <MenuDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
