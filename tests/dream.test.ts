import {describe, expect, it} from 'vitest';
import {contrast, DEFAULT_THEME, presets, themeVars} from '../src/lib/playground/theme/theme';
import {DREAM_LIGHT, pageVars} from '../src/lib/playground/theme/dream';

describe('dream-glass tokens', () => {
  const light = pageVars(DEFAULT_THEME, true, false);
  it('words and gold words read at 4.5:1 on every colour of the light sky and on cards', () => {
    const surfaces = [...light['--pg-sky'].match(/#[0-9a-f]{6}/g)!, DREAM_LIGHT.background, DREAM_LIGHT.card, DREAM_LIGHT.glow];
    expect(surfaces.length).toBe(6);
    for (const s of surfaces) for (const words of [light['--pg-text'], light['--pg-accent']]) expect(contrast(words, s), words + ' on ' + s).toBeGreaterThanOrEqual(4.5);
    expect(contrast(light['--pg-on-accent'], light['--pg-fill'])).toBeGreaterThanOrEqual(4.5);
  });
  it('keeps Night Gold as the dark look, and a chosen mood as it is', () => {
    expect(pageVars(DEFAULT_THEME, true, true)).toMatchObject(themeVars(DEFAULT_THEME));
    for (const p of presets) expect(pageVars(p, false, false)).toMatchObject(themeVars(p));
  });
});
