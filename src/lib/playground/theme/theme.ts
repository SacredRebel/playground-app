// One source of truth for the interface look: a typed theme object -> CSS variables.
export type Theme = {
  id: string; name: string;
  background: string; glow: string; card: string; accent: string; text: string; // #rrggbb
  radius: 'soft' | 'round'; cardStyle: 'glass' | 'solid' | 'soft'; font: 'serif' | 'sans' | 'rounded';
  icons: 'emoji' | 'line'; motion: 'full' | 'gentle' | 'still'; globe: 'night' | 'day' | 'minimal';
};

const base = { radius: 'round', cardStyle: 'glass', font: 'serif', icons: 'line', motion: 'full', globe: 'night' } as const;
export const presets: Theme[] = [
  { ...base, id: 'night-gold', name: 'Night Gold', background: '#0a0f1d', glow: '#2a3658', card: '#172038', accent: '#d8b36a', text: '#f7e7c1' },
  { ...base, id: 'dawn', name: 'Dawn', background: '#fbf3e6', glow: '#f6d9b0', card: '#fffaf2', accent: '#b5762a', text: '#3a2a18', globe: 'day', cardStyle: 'soft' },
  { ...base, id: 'forest', name: 'Forest', background: '#0b1a12', glow: '#1f4a33', card: '#14291d', accent: '#9ccf7a', text: '#e6f2dc' },
  { ...base, id: 'ocean', name: 'Ocean', background: '#061826', glow: '#0f4a6b', card: '#0e2638', accent: '#5fd0d6', text: '#dff4f7' },
  { ...base, id: 'desert-sun', name: 'Desert Sun', background: '#2a140a', glow: '#7a3a14', card: '#3a1f12', accent: '#f2a541', text: '#fbe8d0', font: 'rounded' },
  { ...base, id: 'cosmic-violet', name: 'Cosmic Violet', background: '#120b24', glow: '#3d2470', card: '#1d1438', accent: '#c59cff', text: '#efe6ff' },
  { ...base, id: 'earth-clay', name: 'Earth Clay', background: '#2b1d17', glow: '#5a3a2c', card: '#3a2820', accent: '#d98e5f', text: '#f4e3d6', cardStyle: 'solid', font: 'sans' },
  { ...base, id: 'high-contrast', name: 'High Contrast', background: '#000000', glow: '#000000', card: '#0d0d0d', accent: '#ffd400', text: '#ffffff', cardStyle: 'solid', font: 'sans', motion: 'gentle', globe: 'minimal' },
];
export const DEFAULT_THEME = presets[0];

const HEX = /^#[0-9a-f]{6}$/i;
const ENUMS: Record<string, readonly string[]> = { radius: ['soft', 'round'], cardStyle: ['glass', 'solid', 'soft'], font: ['serif', 'sans', 'rounded'], icons: ['emoji', 'line'], motion: ['full', 'gentle', 'still'], globe: ['night', 'day', 'minimal'] };
const COLORS = ['background', 'glow', 'card', 'accent', 'text'] as const;
export const MAX_IMPORT_BYTES = 4096;

// Returns a clean theme or throws a readable error. Unknown fields are dropped.
export function validateTheme(input: unknown): Theme {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('A theme must be an object.');
  const o = input as Record<string, unknown>;
  const name = typeof o.name === 'string' ? o.name.trim().slice(0, 40) : '';
  if (!name) throw Error('A theme needs a name.');
  const id = typeof o.id === 'string' && /^[a-z0-9-]{1,48}$/.test(o.id) ? o.id : 'custom-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
  const out: Record<string, string> = { id, name };
  for (const k of COLORS) { const v = o[k]; if (typeof v !== 'string' || !HEX.test(v)) throw Error(`${k} must be a colour like #d8b36a.`); out[k] = v.toLowerCase(); }
  for (const [k, allowed] of Object.entries(ENUMS)) { const v = o[k] ?? (DEFAULT_THEME as Record<string, string>)[k]; if (typeof v !== 'string' || !allowed.includes(v)) throw Error(`${k} must be one of ${allowed.join(', ')}.`); out[k] = v; }
  return out as Theme;
}

export function importTheme(json: string): Theme {
  if (new Blob([json]).size > MAX_IMPORT_BYTES) throw Error('That file is too large to be a theme.');
  let data: unknown;
  try { data = JSON.parse(json); } catch { throw Error('That file is not valid JSON.'); }
  return validateTheme(data);
}
export const exportTheme = (t: Theme) => JSON.stringify(validateTheme(t), null, 2);

// WCAG 2.x contrast.
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export function luminance(h: string) { const [r, g, b] = rgb(h).map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
export function contrast(a: string, b: string) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
const mixHex = (a: string, b: string, t: number) => { const [p, q] = [rgb(a), rgb(b)]; return hex(p.map((v, i) => v + (q[i] - v) * t)); };
// Search both directions; a set of opposing surfaces may have no shared foreground.
export function ensureContrast(fg: string, bgs: string[], ratio = 4.5) {
  // Each surface's luminance is worked out once, not again for each of the up to 200 candidates.
  const surfaces = bgs.map(luminance);
  const score = (c: string) => { const l = luminance(c); return Math.min(...surfaces.map(b => (Math.max(l, b) + 0.05) / (Math.min(l, b) + 0.05))); };
  let best = fg, bestScore = score(fg);
  if (bestScore >= ratio) return fg;
  for (let step = 1; step <= 100; step++) {
    for (const target of ['#000000', '#ffffff']) {
      const c = mixHex(fg, target, step / 100);
      const now = score(c);
      if (now >= ratio) return c;
      if (now > bestScore) { best = c; bestScore = now; }
    }
  }
  return best;
}
export type ContrastReport = { theme: Theme; fixed: string[] };
const TEXT_RATIO = 4.5;
const meets = (fg: string, bgs: string[], ratio = TEXT_RATIO) => bgs.every(bg => contrast(fg, bg) >= ratio);

// If there is no common readable text, retain the sky and bring only incompatible
// surfaces toward it. The editor reports every changed field before saving.
export function autoFixContrast(t: Theme): ContrastReport {
  const fixed: string[] = [];
  let {card, glow} = t;
  let text = ensureContrast(t.text, [t.background, card, glow]);
  // Keep text on the same side of all surfaces: translucent cards and gradients
  // must not interpolate across the foreground's luminance.
  const compatible = (surface: string) => meets(text, [surface]) &&
    (luminance(text) > luminance(surface)) === (luminance(text) > luminance(t.background));
  if (![t.background, card, glow].every(compatible)) {
    text = contrast('#000000', t.background) >= contrast('#ffffff', t.background) ? '#000000' : '#ffffff';
    const repair = (surface: string) => {
      if (compatible(surface)) return surface;
      for (let step = 1; step <= 100; step++) {
        const c = mixHex(surface, t.background, step / 100);
        if (compatible(c)) return c;
      }
      return t.background;
    };
    card = repair(card);
    glow = repair(glow);
  }
  const surfaces = [t.background, card, glow];
  let accent = ensureContrast(t.accent, surfaces);
  if (!meets(accent, surfaces)) accent = text;
  if (text !== t.text) fixed.push('text');
  if (accent !== t.accent) fixed.push('accent');
  if (card !== t.card) fixed.push('card');
  if (glow !== t.glow) fixed.push('glow');
  return { theme: { ...t, text, accent, card, glow }, fixed };
}

// The site-wide colours (every preset and saved theme) keep main's rules, so the look Paul
// shaped stays as it is. Mark's stricter repair above is used by the Make it yours editor and imports.
function siteContrast(fg: string, bgs: string[], ratio = 4.5) {
  const ok = (c: string) => bgs.every(b => contrast(c, b) >= ratio);
  if (ok(fg)) return fg;
  const dark = bgs.every(b => luminance(b) < 0.18);
  const target = dark ? '#ffffff' : '#000000';
  for (let t = 0.05; t <= 1.0001; t += 0.05) { const c = mixHex(fg, target, t); if (ok(c)) return c; }
  return target;
}
function siteFix(t: Theme): ContrastReport {
  const fixed: string[] = [];
  const text = siteContrast(t.text, [t.card, t.background]);
  if (text !== t.text) fixed.push('text');
  const accent = siteContrast(t.accent, [t.card, t.background], 3);
  if (accent !== t.accent) fixed.push('accent');
  return { theme: { ...t, text, accent }, fixed };
}

// HSL triplet in the "h s% l%" form the shadcn tokens use.
function hsl(h: string) {
  const [r, g, b] = rgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let hue = 0; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${Math.round(((hue * 60) + 360) % 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}
const FONTS = { serif: "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif", sans: "Inter,system-ui,'Segoe UI',sans-serif", rounded: "ui-rounded,'SF Pro Rounded','Arial Rounded MT Bold','Segoe UI',system-ui,sans-serif" };

export function themeVars(input: Theme): Record<string, string> {
  const t = siteFix(input).theme, light = luminance(t.background) > 0.4;
  const onAccent = contrast('#000000', t.accent) >= contrast('#ffffff', t.accent) ? '#14100a' : '#ffffff';
  const muted = mixHex(t.text, t.card, 0.32), subtle = mixHex(t.card, t.text, 0.1), line = mixHex(t.card, t.text, 0.22);
  return {
    '--background': hsl(t.background), '--foreground': hsl(t.text), '--card': hsl(t.card), '--card-foreground': hsl(t.text),
    '--popover': hsl(t.card), '--popover-foreground': hsl(t.text), '--primary': hsl(t.accent), '--primary-foreground': hsl(onAccent),
    '--secondary': hsl(subtle), '--secondary-foreground': hsl(t.text), '--muted': hsl(subtle), '--muted-foreground': hsl(siteContrast(muted, [t.card, subtle], 4.7)),
    '--accent': hsl(subtle), '--accent-foreground': hsl(t.text), '--border': hsl(line), '--input': hsl(line), '--ring': hsl(t.accent),
    // Filled buttons take the fill, so words in the accent can be darker than the buttons (see dream.ts).
    '--primary-fill': hsl(t.accent), '--pg-fill': t.accent,
    '--destructive': light ? '0 72% 38%' : '0 90% 74%', '--destructive-foreground': light ? '0 0% 100%' : '0 45% 9%',
    '--pg-bg': t.background, '--pg-glow': t.glow, '--pg-card': t.card, '--pg-accent': t.accent, '--pg-text': t.text, '--pg-on-accent': onAccent,
    '--pg-radius': t.radius === 'round' ? '1.5rem' : '0.9rem', '--pg-heading-font': FONTS[t.font], '--pg-scheme': light ? 'light' : 'dark',
    '--pg-card-alpha': t.cardStyle === 'glass' ? '.82' : '1', '--pg-card-shadow': t.cardStyle === 'soft' ? '0 18px 48px -20px' : t.cardStyle === 'glass' ? '0 18px 48px -24px' : '0 0 0 0',
  };
}

// Mark's stricter token rules (platform/visual-theme-contrast, 2026-12-05): every surface pair
// meets WCAG, including input borders and focus rings. Kept as an add-on; the site uses themeVars above.
function hslPrecise(h: string) {
  const [r, g, b] = rgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let hue = 0; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${(((hue * 60) + 360) % 360).toFixed(4)} ${ (s * 100).toFixed(4)}% ${(l * 100).toFixed(4)}%`;
}
export function accessibleThemeVars(input: Theme): Record<string, string> {
  const t = autoFixContrast(input).theme, light = luminance(t.background) > 0.4;
  // Choose the actual foreground, not a near-black substitute for tested black.
  const onAccent = contrast('#14100a', t.accent) >= TEXT_RATIO ? '#14100a' :
    contrast('#000000', t.accent) >= contrast('#ffffff', t.accent) ? '#000000' : '#ffffff';
  const muted = mixHex(t.text, t.card, 0.32);
  let subtle = mixHex(t.card, t.text, 0.1);
  if (!meets(t.text, [subtle])) subtle = t.card;
  const mutedCandidate = ensureContrast(muted, [t.card, subtle]);
  const mutedText = meets(mutedCandidate, [t.card, subtle]) ? mutedCandidate : t.text;
  const inputCandidate = ensureContrast(mixHex(t.card, t.text, 0.22), [t.card, t.background, subtle], 3);
  const inputBorder = meets(inputCandidate, [t.card, t.background, subtle], 3) ? inputCandidate : t.text;
  const ringCandidate = ensureContrast(t.accent, [t.card, t.background, subtle], 3);
  const ring = meets(ringCandidate, [t.card, t.background, subtle], 3) ? ringCandidate : t.text;
  const line = mixHex(t.card, t.text, 0.22);
  return {
    '--background': hslPrecise(t.background), '--foreground': hslPrecise(t.text), '--card': hslPrecise(t.card), '--card-foreground': hslPrecise(t.text),
    '--popover': hslPrecise(t.card), '--popover-foreground': hslPrecise(t.text), '--primary': hslPrecise(t.accent), '--primary-foreground': hslPrecise(onAccent),
    '--secondary': hslPrecise(subtle), '--secondary-foreground': hslPrecise(t.text), '--muted': hslPrecise(subtle), '--muted-foreground': hslPrecise(mutedText),
    '--accent': hslPrecise(subtle), '--accent-foreground': hslPrecise(t.text), '--border': hslPrecise(line), '--input': hslPrecise(inputBorder), '--ring': hslPrecise(ring),
    '--pg-bg': t.background, '--pg-glow': t.glow, '--pg-card': t.card, '--pg-accent': t.accent, '--pg-text': t.text, '--pg-on-accent': onAccent,
    '--pg-radius': t.radius === 'round' ? '1.5rem' : '0.9rem', '--pg-heading-font': FONTS[t.font], '--pg-scheme': light ? 'light' : 'dark',
    '--pg-card-alpha': t.cardStyle === 'glass' ? '.82' : '1', '--pg-card-shadow': t.cardStyle === 'soft' ? '0 18px 48px -20px' : t.cardStyle === 'glass' ? '0 18px 48px -24px' : '0 0 0 0',
  };
}
