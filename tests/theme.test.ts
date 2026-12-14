import {describe, expect, it} from 'vitest';
import {autoFixContrast, contrast, luminance, DEFAULT_THEME, ensureContrast, exportTheme, importTheme, MAX_IMPORT_BYTES, presets, themeVars, accessibleThemeVars, validateTheme} from '../src/lib/playground/theme/theme';

describe('theme object', () => {
  it('every preset is valid and has its own id', () => {
    for (const p of presets) expect(validateTheme(p)).toEqual(p);
    expect(new Set(presets.map(p => p.id)).size).toBe(presets.length);
    expect(DEFAULT_THEME.id).toBe('night-gold');
  });
  it('rejects bad colours, enums and missing names; drops unknown fields', () => {
    expect(() => validateTheme({...DEFAULT_THEME, accent: 'red'})).toThrow(/accent/);
    expect(() => validateTheme({...DEFAULT_THEME, motion: 'wild'})).toThrow(/motion/);
    expect(() => validateTheme({...DEFAULT_THEME, name: '  '})).toThrow(/name/);
    expect(() => validateTheme([])).toThrow();
    const t = validateTheme({...DEFAULT_THEME, id: 'Bad Id!', extra: '<script>'} as never);
    expect(t.id).toMatch(/^[a-z0-9-]+$/);
    expect('extra' in t).toBe(false);
  });
  it('fills missing style choices from Night Gold', () => {
    const {radius, cardStyle, font, icons, motion, globe, ...colours} = DEFAULT_THEME;
    expect(validateTheme(colours).motion).toBe(motion);
  });
});

describe('import / export', () => {
  it('round-trips', () => expect(importTheme(exportTheme(presets[3]))).toEqual(presets[3]));
  it('rejects broken JSON', () => expect(() => importTheme('{nope')).toThrow(/valid JSON/));
  it('rejects oversized files before parsing', () => {
    const big = JSON.stringify({...DEFAULT_THEME, pad: 'x'.repeat(MAX_IMPORT_BYTES)});
    expect(() => importTheme(big)).toThrow(/too large/);
  });
  it('rejects JSON that is not a theme', () => expect(() => importTheme('{"name":"x","accent":"#fff"}')).toThrow());
});

describe('contrast auto-fix', () => {
  it('lifts unreadable text to WCAG AA on cards and sky', () => {
    const bad = {...DEFAULT_THEME, text: '#222a40', accent: '#1d2742'};
    const {theme, fixed} = autoFixContrast(bad);
    expect(fixed).toEqual(['text', 'accent']);
    expect(contrast(theme.text, theme.card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.text, theme.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.accent, theme.card)).toBeGreaterThanOrEqual(3);
  });
  it('preserves Night Gold and makes all existing presets readable', () => {
    expect(autoFixContrast(DEFAULT_THEME).fixed).toEqual([]);
    for (const p of presets) {
      const {theme} = autoFixContrast(p);
      for (const surface of [theme.background, theme.card, theme.glow]) {
        expect(contrast(theme.text, surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.accent, surface)).toBeGreaterThanOrEqual(4.5);
      }
      expect(autoFixContrast(theme).fixed).toEqual([]);
    }
  });
  it('works on light themes too', () => {
    const c = ensureContrast('#f0e6d8', ['#fffaf2']);
    expect(contrast(c, '#fffaf2')).toBeGreaterThanOrEqual(4.5);
  });
  it('the CSS variables always carry the fixed colours', () => {
    expect(themeVars({...DEFAULT_THEME, text: '#222a40'})['--pg-text']).not.toBe('#222a40');
  });
});

describe('theme token regressions', () => {
  const rgbFromHsl = (hsl: string) => {
    const [h, s, l] = hsl.split(' ').map(parseFloat);
    const sat = s / 100, light = l / 100;
    const a = sat * Math.min(light, 1 - light);
    const channel = (n: number) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
    };
    return '#' + channel(0) + channel(8) + channel(4);
  };
  const check = (p: typeof DEFAULT_THEME) => {
    const {theme, fixed} = autoFixContrast(p), v = accessibleThemeVars(p);
    expect(theme.background).toBe(p.background);
    expect(autoFixContrast(theme).fixed).toEqual([]);
    expect(fixed).toEqual(['text', 'accent', 'card', 'glow'].filter(k => theme[k as 'text'] !== p[k as 'text']));
    for (const bg of [theme.background, theme.card, theme.glow]) {
      expect(contrast(theme.text, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(theme.accent, bg)).toBeGreaterThanOrEqual(4.5);
      expect(luminance(theme.text) > luminance(bg)).toBe(luminance(theme.text) > luminance(theme.background));
    }
    expect(contrast(v['--pg-on-accent'], v['--pg-accent'])).toBeGreaterThanOrEqual(4.5);
    for (const [fg, bg, ratio] of [
      ['--foreground', '--background', 4.5], ['--card-foreground', '--card', 4.5],
      ['--popover-foreground', '--popover', 4.5], ['--primary-foreground', '--primary', 4.5],
      ['--muted-foreground', '--muted', 4.5], ['--muted-foreground', '--card', 4.5],
      ['--secondary-foreground', '--secondary', 4.5], ['--accent-foreground', '--accent', 4.5],
      ['--ring', '--background', 3], ['--ring', '--card', 3], ['--ring', '--secondary', 3],
      ['--input', '--background', 3], ['--input', '--card', 3], ['--input', '--secondary', 3],
    ] as const) {
      expect(contrast(rgbFromHsl(v[fg]), rgbFromHsl(v[bg]))).toBeGreaterThanOrEqual(ratio);
    }
  };
  it('repairs opposite sky/card/glow and reports the adjusted surfaces', () => {
    const bad = {...DEFAULT_THEME, background: '#000000', card: '#ffffff', glow: '#777777', text: '#000000'};
    const {fixed} = autoFixContrast(bad);
    expect(fixed).toContain('card');
    check(bad);
  });
  it('chooses a readable button foreground at mid-luminance', () => {
    check({...DEFAULT_THEME, background: '#ffffff', card: '#ffffff', glow: '#ffffff', accent: '#767676', text: '#000000'});
  });
  it('checks the original presets and 256 deterministic custom palettes', () => {
    for (const p of presets) check(p);
    let seed = 84261;
    const color = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return '#' + (seed >>> 8).toString(16).padStart(6, '0');
    };
    for (let i = 0; i < 256; i++) check({...DEFAULT_THEME, background: color(), card: color(), glow: color(), text: color(), accent: color()});
  });
});
