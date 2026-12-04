import {DEFAULT_THEME,presets,validateTheme,type Theme} from './theme';

export type ThemeState = {activeId: string; custom: Theme[]};
export interface ThemeStore {load(uid: string): ThemeState; save(uid: string, state: ThemeState): void}

const key = (uid: string) => 'playground-interface-theme:' + uid;
const empty = (): ThemeState => ({activeId: DEFAULT_THEME.id, custom: []});

export const localThemeStore: ThemeStore = {
  load(uid) {
    try {
      const raw = JSON.parse(localStorage.getItem(key(uid)) || 'null');
      if (!raw) return empty();
      const custom = Array.isArray(raw.custom) ? raw.custom.slice(0, 20).flatMap((t: unknown) => { try { return [validateTheme(t)]; } catch { return []; } }) : [];
      return {activeId: typeof raw.activeId === 'string' ? raw.activeId : DEFAULT_THEME.id, custom};
    } catch { return empty(); }
  },
  save(uid, state) { try { localStorage.setItem(key(uid), JSON.stringify(state)); } catch { /* storage full or blocked: keep the theme for this visit */ } },
};

// Swap this one line for the account-backed store once B-07 useInterfacePreferences lands.
export const themeStore: ThemeStore = localThemeStore;

export const findTheme = (state: ThemeState, id = state.activeId) => presets.find(p => p.id === id) ?? state.custom.find(t => t.id === id) ?? DEFAULT_THEME;
