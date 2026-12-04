import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { FINANCE_PAGES } from '@/lib/flags';
import { useIdentity } from '../contexts/IdentityContext';
import { destinations } from '../lib/playground/navigation';

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

// Paul's original menu (from playground-cosmos-view). Keep these eight first.
const menuItems = [
  { path: '/', label: 'Globe Home', emoji: '🌍' },
  { path: '/avatar', label: 'Avatar System', emoji: '👤' },
  { path: '/worlds', label: 'Explore Worlds', emoji: '🌎' },
  { path: '/projects', label: 'Projects', emoji: '📋' },
  { path: '/create', label: 'Create & Connect', emoji: '🔗' },
  { path: '/tools', label: 'Tools', emoji: '🛠️' },
  { path: '/zomes', label: 'Zomes', emoji: '🧩' },
  { path: '/settings', label: 'Settings', emoji: '⚙️' },
];

const itemClass = 'w-full flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-accent transition-colors text-left focus-visible:ring-2 focus-visible:ring-ring outline-none';

const MenuDrawer: React.FC<MenuDrawerProps> = ({ isOpen, onClose }) => {
  const { role } = useIdentity();
  const own = new Set(menuItems.map(i => i.path));
  const platform = destinations(role, FINANCE_PAGES).filter(d => !own.has(d.path));

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[90]"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-label="Menu"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="fixed left-0 top-0 h-full w-80 max-w-[90vw] bg-background border-r shadow-xl z-[100] overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">Playground</h2>
                <button onClick={onClose} aria-label="Close menu" className="p-2 rounded-full hover:bg-accent transition-colors">
                  <X size={20} />
                </button>
              </div>
              <nav aria-label="Primary destinations" className="space-y-2">
                {menuItems.map(item => (
                  <motion.div key={item.path} whileHover={{ x: 8 }} whileTap={{ scale: 0.98 }}>
                    <Link to={item.path} onClick={onClose} className={itemClass}>
                      <span className="text-xl" aria-hidden>{item.emoji}</span>
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  </motion.div>
                ))}
              </nav>
              {platform.length > 0 && (
                <nav aria-label="Platform" className="mt-6 space-y-1 border-t pt-4">
                  <p className="px-4 pb-1 text-xs uppercase tracking-wider text-muted-foreground">Platform</p>
                  {platform.map(item => (
                    <Link key={item.path} to={item.path} onClick={onClose} className={itemClass}>
                      <span className="min-w-0">
                        <span className="block font-medium">{item.label}</span>
                        <span className="block text-xs text-muted-foreground">{item.detail}</span>
                      </span>
                    </Link>
                  ))}
                  <Link to="/help" onClick={onClose} className="block px-4 py-2 text-sm underline">Help and safety</Link>
                </nav>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default MenuDrawer;
