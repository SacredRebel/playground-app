import { describe, expect, it } from 'vitest';
import { CLOSE_ALT, FAR_MIN_ALT, SOURCES, blocksFor, imageryDown, imageryUp, tilesOf, closestAt, closeFade, closeLift, inUs, minAltAt, tileLat, tileLng, tileX, tileY, zoomFor } from '../src/components/globe/closeImagery';

describe('close-up imagery', () => {
  it('turns a place into its tile and back', () => {
    // Black Mountain Ranch area, zoom 14
    const lat = 33.0, lng = -117.1, z = 14, x = tileX(lng, z), y = tileY(lat, z);
    expect(Math.floor(x)).toBe(2862);
    expect(tileLng(x, z)).toBeCloseTo(lng, 9);
    expect(tileLat(y, z)).toBeCloseTo(lat, 9);
    expect(tileLat(0, 0)).toBeCloseTo(85.0511, 3);
  });

  it('asks only the two free, credited hosts, never with a key', () => {
    for (const s of Object.values(SOURCES)) {
      const u = new URL(s.url(14, 2862, 6528));
      expect(['tiles.maps.eox.at', 'basemap.nationalmap.gov']).toContain(u.host);
      expect(u.protocol).toBe('https:');
      expect(u.search).toBe('');
    }
    expect(SOURCES['eox-2016'].url(1, 0, 0)).toContain('s2cloudless_3857/'); // the 2016 layer, the only CC BY year
    expect(SOURCES['eox-2016'].credit).toContain('2016');
  });

  it('zooms to 0.8 km over US aerial photos, 4 km elsewhere, 53 km when switched off', () => {
    expect(inUs(33.0, -117.1)).toBe(true);
    expect(inUs(48.8, 2.3)).toBe(false);
    expect(minAltAt(33.0, -117.1) * 2124).toBeCloseTo(0.8);
    expect(minAltAt(48.8, 2.3) * 2124).toBeCloseTo(4);
    expect(minAltAt(33.0, -117.1, [])).toBe(FAR_MIN_ALT);
    expect(minAltAt(33.0, -117.1, ['eox-2016']) * 2124).toBeCloseTo(4);
    imageryDown.add('usgs'); // the photo service answered nothing: back off to the satellite's closest
    expect(minAltAt(33.0, -117.1, imageryUp()) * 2124).toBeCloseTo(4);
    imageryDown.add('eox-2016'); // nothing loads at all: still close enough to see the property lines
    expect(closestAt(33.0, -117.1) * 2124).toBeCloseTo(4);
    imageryDown.clear();
    expect(closestAt(33.0, -117.1) * 2124).toBeCloseTo(0.8);
  });

  it('picks a tile zoom near one tile pixel per screen pixel, capped by the source', () => {
    expect(zoomFor(33, 8, 900, 45, 14)).toBe(14);
    expect(zoomFor(33, 2, 900, 45, 16)).toBe(16);
    expect(zoomFor(33, 300, 900, 45, 16)).toBeLessThanOrEqual(10);
  });

  it('leaves the far view untouched', () => {
    expect(closeFade(CLOSE_ALT)).toBe(1);
    expect(closeFade(5)).toBe(1);
    expect(closeFade(0.001)).toBeCloseTo(0.3);
    expect(closeLift(1, 0.0036)).toBe(0.0036);
  });
  it('plans the three blocks and their tiles the way the prefetch and the layer both read them', () => {
    const { sources, blocks } = blocksFor(33.0, -117.1, 1, 1440, 900, 50);
    expect(sources).toEqual(['eox-2016', 'usgs']);
    expect(blocks.map(b => b.n)).toEqual([2, 4, 4]);
    expect(blocks[2].z - blocks[1].z).toBe(1); // a 1440 px view: the coarse patch one level coarser
    expect(blocks[0].z).toBe(10); // close up the first look stays at zoom 10, shared with the neighbours
    expect(blocksFor(33.0, -117.1, 300, 1440, 900, 50).blocks[0].z).toBeLessThan(10); // higher up it follows the view
    // Past the satellite's deepest zoom (14) a 2x2 block at 16 is one enlarged tile, not four.
    const t = tilesOf('eox-2016', 16, 4 * 2862, 4 * 6400, 2);
    expect(t).toHaveLength(1);
    expect(t[0].s).toBe(4);
    expect(tilesOf('usgs', 16, 4 * 2862, 4 * 6400, 2)).toHaveLength(4);
  });
});
