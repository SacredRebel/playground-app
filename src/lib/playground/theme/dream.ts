import {DEFAULT_THEME, themeVars, type Theme} from './theme';

// The dream-glass style (blueprint 162, rule D): the onboarding's morning sky and warm gold, carried through every page.
// This is the one token file. The default look has two versions, switched by the sun / moon button:
//   dark  = Night Gold, unchanged (Paul's look);
//   light = the onboarding's sky, with ivory glass cards, dark violet words and gold buttons.
// A person who picks another mood or shapes their own keeps exactly that; the globe and the 3D scenes stay dark.
//
// Names to use in pages (all set as CSS variables):
//   surfaces  --pg-sky (page) · --pg-card · --pg-glow      words   --pg-text · --muted-foreground
//   gold      --pg-accent (words, lines, focus) · --pg-fill with --pg-on-accent (filled buttons and tabs)
//   shape     --pg-radius (cards) · pills for anything you press
//   motion    --pg-fast (press, hover) · --pg-panel (panels) · --pg-ease
//   space     Tailwind's 1 2 3 4 6 8 = 4 8 12 16 24 32 px, nothing between
//   type      page 30-36 · section 24 · card 18 · text 16 · small 14 · label 12 px, never under 11 px
//   touch     44 px (min-h-11)
export const DREAM_LIGHT: Theme = {
  ...DEFAULT_THEME, name: 'Dream light', cardStyle: 'soft',
  background: '#fff2e6', glow: '#efe6ff', card: '#fffaf3', accent: '#80560f', text: '#2a2140',
};
const GOLD = {fill: '#d8b46a', on: '#1a1408'};

const MOTION = {'--pg-fast': '160ms', '--pg-panel': '280ms', '--pg-ease': 'cubic-bezier(.23,1,.32,1)'};
const sky = (t: Theme) => `radial-gradient(ellipse 120% 900px at 50% -120px, ${t.glow} 0%, color-mix(in srgb, ${t.glow} 30%, ${t.background}) 45%, ${t.background} 100%)`;

// Every variable a page reads, for the look in use. `dream` = the default look (not a mood the person picked).
export function pageVars(theme: Theme, dream: boolean, dark: boolean): Record<string, string> {
  if (!dream || dark) return {...themeVars(theme), ...MOTION, '--pg-sky': sky(theme)};
  return {
    ...themeVars(DREAM_LIGHT), ...MOTION,
    '--pg-sky': 'linear-gradient(180deg, #f6efff 0%, #ffeedd 48%, #edf0ff 100%)',
    '--pg-fill': GOLD.fill, '--pg-on-accent': GOLD.on, '--primary-fill': '40 59% 63%', '--primary-foreground': '40 53% 7%',
  };
}
