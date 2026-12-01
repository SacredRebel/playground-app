
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { FINANCE_PAGES } from "@/lib/flags";

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const MenuDrawer: React.FC<MenuDrawerProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  const menuItems = [
    { path: '/', label: 'Globe Home', emoji: '🌍' },
    { path: '/account', label: 'My account', emoji: '🌱' },
    { path: '/higher-self', label: 'My Higher Self', emoji: '✨' },
    { path: '/spatial', label: 'Enter spatial world', emoji: '🌍' },
    { path: '/progress', label: 'Higher Self evolution', emoji: '🌟' },
    { path: '/challenges', label: 'Teams & challenges', emoji: '🤝' },
    { path: '/my-missions', label: 'My missions & contributions', emoji: '✅' },
    { path: '/steward-review', label: 'Steward review', emoji: '📋' },
    { path: '/missions', label: 'Mission library', emoji: '🌿' },
    { path: '/avatar', label: 'Portrait studio', emoji: '👤' },
    { path: '/land-research', label: 'Restricted land research', emoji: '📋' },
    { path: '/land-atlas', label: 'Land discovery atlas', emoji: '🗺️' },
    { path: '/communities', label: 'Regenerative communities', emoji: '🌱' },
    { path: '/worlds/black-mountain', label: 'Black Mountain masterplan', emoji: '⛰️' },
    { path: '/worlds/future-earth', label: 'Future Earth world game', emoji: '🌱' },
    { path: '/worlds', label: 'Explore Worlds', emoji: '🌎' },
    { path: '/projects', label: 'Projects', emoji: '📋' },
    { path: '/create', label: 'Create & Connect', emoji: '🔗' },
    ...(FINANCE_PAGES ? [
      { path: '/invest', label: 'Trading', emoji: '📈' },
      { path: '/reward-admin', label: 'QA reward administration', emoji: '🔒' },
      { path: '/wallet', label: 'Wallet', emoji: '💳' },
    ] : []),
    { path: '/tools', label: 'Tools', emoji: '🛠️' },
    { path: '/zomes', label: 'Zomes', emoji: '🧩' },
    { path: '/help', label: 'Help and safety', emoji: '❔' },
    { path: '/settings', label: 'Settings', emoji: '⚙️' },
  ];

  const handleNavigation = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={onClose}
          />
          
          {/* Drawer */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="fixed left-0 top-0 h-full w-80 bg-background border-r shadow-xl z-50 overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">Playground</h2>
                <button
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-accent transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <nav className="space-y-2">
                {menuItems.map((item) => (
                  <motion.button
                    key={item.path}
                    onClick={() => handleNavigation(item.path)}
                    className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left"
                    whileHover={{ x: 8 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <span className="text-xl">{item.emoji}</span>
                    <span className="font-medium">{item.label}</span>
                  </motion.button>
                ))}
              </nav>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default MenuDrawer;
