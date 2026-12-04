// Builds src/data/ecovillage-map.json from a local checkout of SacredRebel/EcoVillage-map (Apache-2.0).
// usage: node scripts/import-ecovillage-map.mjs <path to EcoVillage-map checkout>
// Keeps only name, coordinates, region, website and source; contacts, parcels and prices stay behind.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

export const SOURCE_REPO = 'https://github.com/SacredRebel/EcoVillage-map';
export const LICENCE = 'Apache-2.0';
// Plain text on purpose: the repository is private until Paul decides, so no link that would 404.
export const ATTRIBUTION = 'Source: EcoVillage-map by Sacred Rebel, Apache-2.0';

// Coarse continent boxes, matching the region ids the app already uses.
export function regionOf(lat, lng) {
  if (lng < -25) return lat >= 12 ? 'north-america' : 'south-america';
  if (lat < -10 && lng > 110) return 'oceania';
  if (lat >= 35 && lng < 45) return 'europe';
  if (lng < 52 && lat < 37) return 'africa';
  return 'asia';
}

// A top-level `key: 'value'` or `key: "value"` line (two-space indent = the property object itself).
const str = (block, key) => {
  const m = block.match(new RegExp('^  ' + key + ':\\s*([\'"])((?:\\\\.|(?!\\1).)*)\\1', 'm'));
  return m ? m[2].replace(/\\(.)/g, '$1') : undefined;
};

// One property module -> one listed place, or null when it has no id, name or valid centre.
export function parseProperty(text, file, commit = 'main') {
  const start = text.search(/export const \w+_PROPERTY\s*=\s*\{/);
  if (start < 0) return null;
  const block = text.slice(start);
  const id = str(block, 'id'), name = str(block, 'name');
  const c = block.match(/^\s*center:\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/m);
  const website = str(block, 'website') ?? null;
  if (!id || !name || !c) return null;
  const lat = Number(c[1]), lng = Number(c[2]);
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || !/^[a-z0-9-]+$/.test(id)) return null;
  return {id, name: name.slice(0, 80), lat, lng, region: regionOf(lat, lng), website: website && /^https:\/\//.test(website) ? website : null, source: `${SOURCE_REPO}/blob/${commit}/properties/${file}`};
}

export function importDir(dir) {
  let commit = 'main';
  try { commit = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(); } catch { /* not a git checkout */ }
  const files = readdirSync(join(dir, 'properties')).filter(f => f.endsWith('.js')).sort();
  const nodes = files.map(f => parseProperty(readFileSync(join(dir, 'properties', f), 'utf8'), f, commit)).filter(Boolean);
  return {source: SOURCE_REPO, commit, licence: LICENCE, attribution: ATTRIBUTION, nodes};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = process.argv[2];
  if (!dir) { console.error('usage: node scripts/import-ecovillage-map.mjs <EcoVillage-map checkout>'); process.exit(1); }
  const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'ecovillage-map.json');
  const data = importDir(dir);
  writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
  console.log(`wrote ${data.nodes.length} places to ${out}`);
}
