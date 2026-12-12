import { useSyncExternalStore } from 'react';

// The one switch for close-up satellite imagery. Empty list = off: no tile requests, the 53 km zoom limit, no extra credits.
// Drop one name to drop that source.
export const CLOSE_IMAGERY: ImagerySource[] = ['eox-2016', 'usgs'];

export type ImagerySource = 'eox-2016' | 'usgs';
const KM = 2124; // km per globe unit (EARTH_RADIUS 3 = 6371 km)
export const CLOSE_ALT = 320 / KM; // camera height where the close imagery starts to fade in
export const FAR_MIN_ALT = 0.025; // the original closest zoom (53 km), kept when the imagery is off

// Free, no key, commercial use allowed. EOX: only the 2016 mosaic is CC BY (2018+ is non-commercial). USGS: public domain.
export const SOURCES: Record<ImagerySource, { maxZoom: number; url(z: number, x: number, y: number): string; credit: string; short: string }> = {
  'eox-2016': {
    maxZoom: 14,
    url: (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`,
    credit: 'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)',
    short: 'EOX Sentinel-2 2016',
  },
  usgs: {
    maxZoom: 16,
    url: (z, x, y) => `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`,
    credit: 'USDA, USGS The National Map: Orthoimagery (refreshed June 2024)',
    short: 'USGS 2024',
  },
};

// USGS covers the United States only; outside it the service returns blank tiles.
// shortcut: boxes for the lower 48, Alaska and Hawaii; border tiles may still come back blank (those are skipped).
const US = [[24.4, 49.4, -124.9, -66.8], [51, 71.5, -170, -129.9], [18.8, 22.4, -160.3, -154.7]];
export const inUs = (lat: number, lng: number) => US.some(([s, n, w, e]) => lat >= s && lat <= n && lng >= w && lng <= e);
export const usgsHere = (lat: number, lng: number, on = CLOSE_IMAGERY) => on.includes('usgs') && inUs(lat, lng);

// Closest camera distance (globe units): 0.8 km over US aerial photos (a 300 m property then fills half the view;
// the 2 m photos are enlarged about 2x there), 4 km where only the 10 m satellite mosaic exists.
// Sources that answered nothing for the last block asked (a service down): the closest zoom then backs off to what
// still loads, instead of enlarging a coarser picture into mush. Slow is not down: only a finished, empty answer counts.
export const imageryDown = new Set<ImagerySource>();
export const imageryUp = () => CLOSE_IMAGERY.filter(s => !imageryDown.has(s));
// The close-up camera's closest distance. With no pictures at all the property lines are still worth seeing, so never above 4 km.
export const closestAt = (lat: number, lng: number) => Math.min(minAltAt(lat, lng, imageryUp()), 4 / KM);

export function minAltAt(lat: number, lng: number, on = CLOSE_IMAGERY) {
  if (!on.length) return FAR_MIN_ALT;
  return (usgsHere(lat, lng, on) ? 0.8 : on.includes('eox-2016') ? 4 : 53) / KM;
}

// Web Mercator tiles (x east, y south), as both services serve them.
export const tileX = (lng: number, z: number) => ((lng + 180) / 360) * 2 ** z;
export const tileY = (lat: number, z: number) => { const r = (lat * Math.PI) / 180; return ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * 2 ** z; };
export const tileLng = (x: number, z: number) => (x / 2 ** z) * 360 - 180;
export const tileLat = (y: number, z: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;

// Zoom where one tile pixel is about one screen pixel, for a camera looking straight down from `altKm`.
export function zoomFor(lat: number, altKm: number, viewHeightPx: number, fovDeg: number, maxZoom: number) {
  const metresPerPx = (2 * altKm * 1000 * Math.tan((fovDeg * Math.PI) / 360)) / viewHeightPx;
  const z = Math.round(Math.log2((156543.03 * Math.cos((lat * Math.PI) / 180)) / metresPerPx));
  return Math.max(2, Math.min(maxZoom, z));
}

// The three blocks the close-up layer paints for a view: [0] a quick first look (2x2), [1] a coarse 4x4 that reaches the
// screen edges, [2] the sharp 4x4 in the middle. Shared with the prefetch, so a warmed tile is the very one asked for.
export function blocksFor(lat: number, lng: number, altKm: number, viewW: number, viewH: number, fovDeg: number) {
  const sources = CLOSE_IMAGERY.filter(s => s !== 'usgs' || usgsHere(lat, lng));
  const zSharp = zoomFor(lat, altKm, viewH, fovDeg, Math.max(...sources.map(s => SOURCES[s].maxZoom)));
  // The coarse patch is one level coarser when a 2048 px block reaches the screen edges, else two.
  const coarse = Math.max(viewW, viewH) <= 1536 ? 1 : 2;
  // The first look is never finer than zoom 10 (2x2 tiles ~60 km across): neighbouring places share it, so the few tiles
  // fetched ahead cover them all and a landing shows a (soft) picture at once, then sharpens in place.
  const blocks = [[Math.max(1, Math.min(10, zSharp - coarse - 2)), 2], [zSharp - coarse, 4], [zSharp, 4]].map(([z, n]) => ({ z, n, x0: Math.round(tileX(lng, z)) - n / 2, y0: Math.round(tileY(lat, z)) - n / 2 }));
  return { sources, blocks };
}

// The tiles of one source covering a block; a source without that zoom gives its deepest level, enlarged s times.
export function tilesOf(name: ImagerySource, z: number, x0: number, y0: number, n: number) {
  const src = SOURCES[name], zs = Math.min(z, src.maxZoom), s = 2 ** (z - zs), max = 2 ** zs, out: { url: string; tx: number; ty: number; s: number }[] = [];
  for (let ty = Math.floor(y0 / s); ty <= Math.floor((y0 + n - 1) / s); ty++) {
    if (ty < 0 || ty >= max) continue;
    for (let tx = Math.floor(x0 / s); tx <= Math.floor((x0 + n - 1) / s); tx++) out.push({ url: src.url(zs, ((tx % max) + max) % max, ty), tx, ty, s });
  }
  // Middle first: a slow service (the US photos come about one a second) fills the view's centre before its edges.
  const mid = (v: number, o: number) => (v + 0.5) * s - (o + n / 2);
  return out.sort((a, b) => mid(a.tx, x0) ** 2 + mid(a.ty, y0) ** 2 - (mid(b.tx, x0) ** 2 + mid(b.ty, y0) ** 2));
}

// One tile picture; a first look fetched ahead (prefetchFirstLook) is handed over from memory, not fetched again
// (the browser's cache did not always give it back).
const warm = new Map<string, Promise<HTMLImageElement | null>>();
export function loadTile(url: string) {
  return warm.get(url) ?? fetchTile(url);
}
function fetchTile(url: string) {
  return new Promise<HTMLImageElement | null>(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = setTimeout(() => resolve(null), 20000); // the timer runs while the tile waits in the browser's queue: slow links need it
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

// Fetches the satellite first look for a landing ahead of time, so the land shows a picture the moment a flight lands
// instead of the plain globe (one satellite tile takes seconds on a slow link). A failed one is asked again later.
export function prefetchFirstLook(lat: number, lng: number, altKm: number, viewW: number, viewH: number, fovDeg: number) {
  if (typeof Image === 'undefined') return [];
  const b = blocksFor(lat, lng, altKm, viewW, viewH, fovDeg).blocks[0];
  return tilesOf('eox-2016', b.z, b.x0, b.y0, b.n).map(({ url }) => {
    if (!warm.has(url)) warm.set(url, fetchTile(url).then(img => (img || warm.delete(url), img)));
    return url;
  });
}

// Which credits are on screen right now; the page's credit line reads it.
let credit: string | null = null;
const listeners = new Set<() => void>();
export function setImageryCredit(next: string | null) {
  if (next === credit) return;
  credit = next;
  listeners.forEach(l => l());
}
export const useImageryCredit = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l); }, () => credit);

// Close-up reading (independent of the switch): things floating over the ground come down to it as the camera does,
// so they stay on their place instead of sliding across the land. Unchanged above the close-up height.
export const closeLift = (alt: number, lift: number) => Math.min(lift, alt * 0.024);
// The Lemuria ring and the network lines step back to 30% close up, so the land and the property lines read.
export const closeFade = (alt: number) => (alt >= CLOSE_ALT ? 1 : 0.3 + 0.7 * Math.max(0, (alt - CLOSE_ALT * 0.5) / (CLOSE_ALT * 0.5)));
