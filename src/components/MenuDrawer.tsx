import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Glyph } from './theme/Glyph';
import { useInterfaceTheme } from './theme/InterfaceTheme';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { FINANCE_PAGES } from '@/lib/flags';
import { useIdentity } from '../contexts/IdentityContext';
import { drawerIntentions, HELP, menu } from '../lib/playground/navigation';

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const itemClass = 'flex min-h-11 w-full items-center gap-3 rounded-full px-4 py-2.5 text-left text-[var(--pg-text)] outline-none transition-colors hover:bg-[color-mix(in_srgb,var(--pg-text)_7%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]';
const activeClass = ' bg-[color-mix(in_srgb,var(--pg-accent)_10%,transparent)] !text-[var(--pg-accent)] ring-1 ring-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)]';

const MenuDrawer: React.FC<MenuDrawerProps> = ({ isOpen, onClose }) => {
  const { role } = useIdentity();
  const { still } = useInterfaceTheme();
  const groups = menu(role, FINANCE_PAGES);
  // One compact entry per intention (Mark's five), with every other destination retained below by place.
  const primaryPaths = drawerIntentions.map(i => i.path);
  const primary = drawerIntentions.flatMap(({ path, label }) => groups.flatMap(g => g.items).filter(item => item.path === path).map(item => ({ item, intention: label })));
  const secondary = groups.map(g => ({ ...g, items: g.items.filter(item => !primaryPaths.includes(item.path)) })).filter(g => g.items.length > 0);
  const { pathname } = useLocation();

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
            transition={{ type: 'tween', duration: still ? 0 : 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="fixed left-0 top-0 z-[100] h-full w-80 max-w-[90vw] overflow-y-auto overscroll-contain border-r border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-[radial-gradient(ellipse_at_0%_0%,var(--pg-glow),var(--pg-card)_55%,var(--pg-bg))] shadow-[0_0_60px_rgba(0,0,0,.6)]"
          >
            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))]">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="pg-heading text-2xl text-[var(--pg-accent)]">Playground</h2>
                <button onClick={onClose} aria-label="Close menu" className="grid min-h-11 min-w-11 place-items-center rounded-full p-2 text-[var(--pg-text)] transition-colors hover:bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]">
                  <X size={20} />
                </button>
              </div>
              <div className="space-y-4">
                <nav aria-label="Primary destinations">
                  <ul className="space-y-0.5">
                    {primary.map(({ item, intention }) => (
                      <li key={item.path}>
                        <Link to={item.path} onClick={onClose} aria-current={pathname === item.path ? 'page' : undefined} className={itemClass + (pathname === item.path ? activeClass : '')}>
                          <span className="text-xl" aria-hidden><Glyph e={item.emoji}/></span>
                          <span className="min-w-0">
                            <span className="block font-medium">{intention ?? item.label}</span>
                            <span className="block text-xs text-[color-mix(in_srgb,var(--pg-text)_75%,transparent)]">{item.detail}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
                {secondary.map((g, i) => (
                  <nav key={i} aria-label={g.label ? `${g.label} — more tools` : 'More tools'} className={i ? 'pt-2' : ''}>
                    {g.label && <p className="px-4 pb-1 text-sm text-[var(--pg-accent)]">{g.label}</p>}
                    <ul className="space-y-0.5">
                      {g.items.map(item => (
                        <li key={item.path}>
                          <Link to={item.path} onClick={onClose} aria-current={pathname === item.path ? 'page' : undefined} className={itemClass + (pathname === item.path ? activeClass : '')}>
                            <span className="text-xl" aria-hidden><Glyph e={item.emoji}/></span>
                            <span className="min-w-0">
                              <span className="block font-medium">{item.label}</span>
                              <span className="block text-xs text-[color-mix(in_srgb,var(--pg-text)_75%,transparent)]">{item.detail}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                ))}
              </div>
              <Link to="/help" onClick={onClose} className={itemClass + ' mt-3'}><span className="text-xl" aria-hidden><Glyph e={HELP.emoji}/></span><span className="font-medium">{HELP.detail}</span></Link>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default MenuDrawer;
