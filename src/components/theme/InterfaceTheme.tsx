import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {useReducedMotion} from 'framer-motion';
import {useIdentity} from '../../contexts/IdentityContext';
import {useSettings} from '../../contexts/SettingsContext';
import {DEFAULT_THEME,themeVars,type Theme} from '../../lib/playground/theme/theme';
import {findTheme,themeStore,type ThemeState} from '../../lib/playground/theme/storage';

type Ctx = {
  theme: Theme; state: ThemeState; still: boolean; ambient: boolean;
  setActive(id: string): void; saveCustom(t: Theme): void; removeCustom(id: string): void; preview(t: Theme | null): void; reset(): void;
};
const ThemeCtx = createContext<Ctx | null>(null);

// Applies the active theme as CSS variables on <html>; every themed surface reads those variables.
export function InterfaceThemeProvider({children}: {children: ReactNode}) {
  const {session} = useIdentity(); const uid = session?.user.id ?? 'guest';
  const [state, setState] = useState<ThemeState>(() => themeStore.load(uid));
  const [draft, setDraft] = useState<Theme | null>(null);
  const {settings} = useSettings();
  const reduced = Boolean(useReducedMotion()) || settings.reducedMotion;
  useEffect(() => { setState(themeStore.load(uid)); setDraft(null); }, [uid]);
  const theme = draft ?? findTheme(state);
  useEffect(() => {
    const root = document.documentElement, vars = Object.entries(themeVars(theme));
    // --pg-* reach every page (drawer, globe chrome); the shared tokens re-theme the personal-page shell and any .pg-themed panel.
    let tag = document.getElementById('pg-theme');
    if (!tag) { tag = document.createElement('style'); tag.id = 'pg-theme'; document.head.appendChild(tag); }
    tag.textContent = `:root{${vars.filter(([k]) => k.startsWith('--pg-')).map(([k, v]) => `${k}:${v}`).join(';')}}html.night,.pg-themed{${vars.filter(([k]) => !k.startsWith('--pg-')).map(([k, v]) => `${k}:${v}`).join(';')}}`;
    root.dataset.pgMotion = reduced ? 'still' : theme.motion; root.dataset.pgIcons = theme.icons; root.dataset.pgCard = theme.cardStyle;
  }, [theme, reduced]);
  const value = useMemo<Ctx>(() => {
    const commit = (next: ThemeState) => { setState(next); themeStore.save(uid, next); };
    return {
      theme, state, still: reduced || theme.motion === 'still', ambient: !reduced && theme.motion === 'full',
      setActive: id => { setDraft(null); commit({...state, activeId: id}); },
      saveCustom: t => { setDraft(null); commit({activeId: t.id, custom: [...state.custom.filter(c => c.id !== t.id), t].slice(-20)}); },
      removeCustom: id => commit({activeId: state.activeId === id ? DEFAULT_THEME.id : state.activeId, custom: state.custom.filter(c => c.id !== id)}),
      preview: setDraft,
      reset: () => { setDraft(null); commit({...state, activeId: DEFAULT_THEME.id}); },
    };
  }, [theme, state, reduced, uid]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

// Outside the provider (embeds, tests) the default theme applies.
export function useInterfaceTheme(): Ctx {
  const c = useContext(ThemeCtx); const reduced = Boolean(useReducedMotion());
  return c ?? {theme: DEFAULT_THEME, state: {activeId: DEFAULT_THEME.id, custom: []}, still: reduced, ambient: !reduced, setActive() {}, saveCustom() {}, removeCustom() {}, preview() {}, reset() {}};
}
