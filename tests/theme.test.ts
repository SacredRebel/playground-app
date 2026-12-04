import {describe, expect, it} from 'vitest';
import {autoFixContrast, contrast, DEFAULT_THEME, ensureContrast, exportTheme, importTheme, MAX_IMPORT_BYTES, presets, themeVars, validateTheme} from '../src/lib/playground/theme/theme';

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
  it('leaves readable presets alone', () => {
    for (const p of presets) expect(autoFixContrast(p).fixed).toEqual([]);
  });
  it('works on light themes too', () => {
    const c = ensureContrast('#f0e6d8', ['#fffaf2']);
    expect(contrast(c, '#fffaf2')).toBeGreaterThanOrEqual(4.5);
  });
  it('the CSS variables always carry the fixed colours', () => {
    expect(themeVars({...DEFAULT_THEME, text: '#222a40'})['--pg-text']).not.toBe('#222a40');
  });
});
