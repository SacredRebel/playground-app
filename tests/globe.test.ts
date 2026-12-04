import {describe, expect, it} from 'vitest';
import {clusterByScreen, clusterSignature} from '../src/lib/playground/globe/cluster';
// @ts-expect-error plain ESM script without types
import {parseProperty, regionOf} from '../scripts/import-ecovillage-map.mjs';
import data from '../src/data/ecovillage-map.json';

describe('screen clustering', () => {
  it('groups near points under the highest-ranked lead and keeps far ones apart', () => {
    const cs = clusterByScreen([{id: 'a', x: 0, y: 0, rank: 1}, {id: 'b', x: 10, y: 5, rank: 5}, {id: 'c', x: 400, y: 300, rank: 1}], 42);
    expect(cs).toHaveLength(2);
    const near = cs.find(c => c.ids.length === 2)!;
    expect(near.lead).toBe('b');
    expect([near.x, near.y]).toEqual([10, 5]);
  });
  it('splits as the points spread apart (zooming in)', () => {
    const pts = (s: number) => Array.from({length: 7}, (_, i) => ({id: 'p' + i, x: 500 + i * s, y: 300, rank: 0}));
    expect(clusterByScreen(pts(2))).toHaveLength(1);
    expect(clusterByScreen(pts(60))).toHaveLength(7);
    expect(clusterSignature(clusterByScreen(pts(2)))).toBe('p0+7');
  });
  it('stays fast with a thousand points', () => {
    const pts = Array.from({length: 1000}, (_, i) => ({id: 'n' + i, x: (i * 37) % 1440, y: (i * 91) % 900, rank: i % 3}));
    const t = performance.now(); for (let k = 0; k < 20; k++) clusterByScreen(pts); expect((performance.now() - t) / 20).toBeLessThan(8);
  });
});

describe('EcoVillage-map importer', () => {
  const mod = `const X='a';\nexport const HOWARD_PROPERTY = {\n  id: 'howard',\n  name: "Howard's Place",\n  center: [34.424346, -119.319557],\n  cta: { contacts: [{ name: 'Someone', email: 'x@y.z' }] },\n  zones: []\n};`;
  it('keeps only name, coordinates, region, website and source', () => {
    const n = parseProperty(mod, 'howard.js', 'abc');
    expect(n).toEqual({id: 'howard', name: "Howard's Place", lat: 34.424346, lng: -119.319557, region: 'north-america', website: null, source: 'https://github.com/SacredRebel/EcoVillage-map/blob/abc/properties/howard.js'});
    expect(JSON.stringify(n)).not.toContain('@');
  });
  it('rejects modules without a property, a centre or a sane id', () => {
    expect(parseProperty('export const A = 1;', 'a.js')).toBeNull();
    expect(parseProperty(mod.replace(/ {2}center.*\n/, ''), 'h.js')).toBeNull();
    expect(parseProperty(mod.replace('34.424346', '134.4'), 'h.js')).toBeNull();
    expect(parseProperty(mod.replace("'howard'", "'../x'"), 'h.js')).toBeNull();
  });
  it('maps regions', () => {
    expect(regionOf(34, -119)).toBe('north-america');
    expect(regionOf(-15, -60)).toBe('south-america');
    expect(regionOf(48, 11)).toBe('europe');
    expect(regionOf(-1, 36)).toBe('africa');
    expect(regionOf(-33, 151)).toBe('oceania');
    expect(regionOf(28, 84)).toBe('asia');
  });
  it('the committed dataset is attributed and minimal', () => {
    expect(data.licence).toBe('Apache-2.0');
    expect(data.attribution).toMatch(/EcoVillage-map/);
    for (const n of data.nodes) expect(Object.keys(n).sort()).toEqual(['id', 'lat', 'lng', 'name', 'region', 'source', 'website']);
  });
});
