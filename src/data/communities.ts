import type { Node } from '../hooks/useNodes';
import ecovillage from './ecovillage-map.json';

// Static community registry (UI side), merged over the database nodes until the backend seeds them.
// Coordinates: the property centres in SacredRebel/EcoVillage-map (properties/*.js), public addresses.
// Status stays inside the database enum; `stage` is the honest label shown on the card.
export const LEMURIA_WORLDS_URL = 'https://lemuria-worlds.vercel.app';
export const LEMURIA_SITE_URL = 'https://lemuria.life';
// The walkable Black Mountain twin, built from SacredRebel/black-mountain-spatial (real ground, concept buildings).
export const BLACK_MOUNTAIN_MAP_URL = 'https://black-mountain-spatial.vercel.app/twin/';

export const communityRegistry: Node[] = [
  {
    id: 'lemuria', name: 'Lemuria', lat: 34.42419, lng: -119.212339, status: 'concept', region: 'north-america', node_type: 'network',
    stage: 'First official community · headquarters planned at Black Mountain Ranch',
    description: 'Lemuria is the first official community on Playground: a regenerative village network in the Ojai Valley, California, with its spatial worlds (the Sanctuary, the village and the seven worlds) in Lemuria Worlds.',
    url: LEMURIA_SITE_URL, officialUrl: LEMURIA_SITE_URL, worldsUrl: LEMURIA_WORLDS_URL, mapUrl: BLACK_MOUNTAIN_MAP_URL,
    source_url: 'https://github.com/SacredRebel/EcoVillage-map',
  },
  {
    id: 'black-mountain-ranch', parent: 'lemuria', name: 'Black Mountain Ranch', lat: 34.42419, lng: -119.212339, status: 'proposal', region: 'north-america', node_type: 'property',
    stage: 'Future Lemuria headquarters · proposal (the ranch is on the market, not acquired)',
    description: '63 county parcels (about 3,380 recorded acres) on Ojai Santa Paula Road, Upper Ojai. The planned Lemuria headquarters.',
    mapUrl: BLACK_MOUNTAIN_MAP_URL,
  },
  {
    id: 'sulphur-mountain', parent: 'lemuria', name: 'Sulphur Mountain Eco-Village', lat: 34.433086, lng: -119.155336, status: 'proposal', region: 'north-america', node_type: 'property',
    stage: 'Lemuria pilot · operating property, not yet verified on Playground',
    description: 'About 9.5 acres on Sulphur Mountain Road with a residence, barn and garage; the current home of the eco-village founding team.',
    website: 'https://sulphurmountainroad.vercel.app',
  },
  {
    id: 'howard', parent: 'lemuria', name: 'Howard Property', lat: 34.424346, lng: -119.319557, status: 'proposal', region: 'north-america', node_type: 'property',
    stage: 'Proposal draft · private land, owner invites agriculture ideas',
    description: 'About 44 acres on Baldwin Road, Ojai: raw land and a residence. Not for sale.',
  },
  {
    id: 'keris-property', parent: 'lemuria', name: "Keri's Property", lat: 34.432692, lng: -119.331337, status: 'concept', region: 'north-america', node_type: 'property',
    stage: 'Starting point · family stewardship, not for sale',
    description: 'About 34 acres on De La Garrigue Road, Ojai, held within the family circle.',
  },
  {
    id: 'chers-property', parent: 'lemuria', name: "Cher's Property", lat: 34.401922, lng: -119.288981, status: 'concept', region: 'north-america', node_type: 'property',
    stage: 'Starting point · on the market',
    description: 'Two acres on Encino Drive, Oak View, with the main house and the Quan Yin rose garden.',
  },
  {
    id: 'rose-valley', parent: 'lemuria', name: 'Rose Valley Property', lat: 34.547673, lng: -119.190635, status: 'proposal', region: 'north-america', node_type: 'property',
    stage: 'Acquisition target · for sale',
    description: 'A 40-acre inholding on Rose Valley Road surrounded by Los Padres National Forest.',
  },
];

// Communities that live online (from Explore Worlds). They have no physical place, so the globe
// floats them in a ring of satellites above the Earth; they are never given a location.
const online = (id: string, name: string, website: string, description: string, stage: string, parent?: string): Node =>
  ({ id, name, website, description, stage, parent, online: true, status: 'concept', region: 'online', node_type: 'online', lat: 0, lng: 0 });
export const onlineCommunities: Node[] = [
  online('lemuria-worlds', 'Lemuria Worlds', LEMURIA_WORLDS_URL, "Walk the Sanctuary and Lemuria's seven worlds in 3D.", "Lemuria's spatial worlds · concept", 'lemuria'),
  online('lightbody-love', 'Lightbody Love', 'https://www.instagram.com/lightbody.love/', 'Spiritual growth and consciousness expansion community.', 'Online community'),
  online('decentraland', 'Decentraland', 'https://decentraland.org/', 'Virtual world owned by its users, built on blockchain.', 'Outside virtual world · a link, not run by Playground'),
  online('metaworld', 'Metaworld', 'https://horizon.meta.com/', "Meta's Horizon virtual reality social platform.", 'Outside virtual world · a link, not run by Playground'),
];
// Drawing spot on the satellite ring (evenly spaced longitudes on the equator): a place to draw, not a location.
export function placeOnRing(nodes: Node[]): Node[] {
  return nodes.map((n, i) => ({ ...n, lat: 0, lng: -180 + (360 * (i + 0.5)) / nodes.length }));
}

// Lemuria's seven worlds, opened in Lemuria Worlds. Lines from the worlds' own data (seven-worlds.v1.json).
export type World = { id: string; name: string; line: string; path: string; picture?: string; emoji?: string };
export const lemuriaWorlds: World[] = [
  { id: 'lemurian-sanctuary', name: 'Lemurian Sanctuary', line: 'Arrival temple and quiet gathering gardens', path: '/worlds/lemurian-sanctuary', picture: '/worlds/lemurian-sanctuary.webp' },
  { id: 'living-gardens', name: 'Living Gardens', line: 'Food forest, raised beds and nursery', path: '/worlds/gallery', picture: '/worlds/living-gardens.webp' },
  { id: 'water-sanctuary', name: 'Water Sanctuary', line: 'Water stewardship, pond boardwalk and wetland', path: '/worlds/gallery', picture: '/worlds/water-sanctuary.webp' },
  { id: 'house-of-wisdom', name: 'House of Wisdom', line: 'Open library and learning pavilion', path: '/worlds/gallery', picture: '/worlds/house-of-wisdom.webp' },
  { id: 'community-circle', name: 'Community Circle', line: 'Meeting forum, food commons and shaded seating', path: '/worlds/gallery', picture: '/worlds/community-circle.webp' },
  { id: 'black-mountain-ranch', name: 'Black Mountain Ranch', line: 'Illustrative ranch concept: farms, homes, wellness and studio', path: '/worlds/black-mountain', emoji: '⛰️' },
  { id: 'future-earth', name: 'Future Earth', line: 'Concept community network and renewable infrastructure', path: '/worlds/future-earth', emoji: '🌍' },
];
export const worldUrl = (w: World) => LEMURIA_WORLDS_URL + w.path;
// The same world framed inside Playground, so the character card goes with it.
export const worldEnterPath = (w: World) => '/enter/lemuria?world=' + w.id;
// The EcoVillage-map repository is private: credit it in words; a link would 404 for guests.
export const PRIVATE_SOURCE = 'https://github.com/SacredRebel/EcoVillage-map';
// A community's own worlds (only Lemuria has worlds so far).
export const worldsOf = (id: string): World[] => (id === 'lemuria' ? lemuriaWorlds : []);
// Explore's kinds: place-based (it stands on its real place), online (it floats), worlds (it has or is a world).
export type Kind = 'all' | 'place' | 'online' | 'worlds';
export function isKind(n: Node, kind: Kind) {
  if (kind === 'place') return !n.online;
  if (kind === 'online') return Boolean(n.online);
  if (kind === 'worlds') return worldsOf(n.id).length > 0 || (Boolean(n.online) && /world/i.test(n.name + ' ' + (n.stage ?? '')));
  return true;
}

// A community's name for breadcrumbs, without loading the catalog.
export function communityName(id: string) {
  return [...communityRegistry, ...onlineCommunities, ...ecovillage.nodes].find(n => n.id === id)?.name ?? 'Community';
}

// Registry entries replace database rows with the same id (the database only has regional pins),
// but a database "verified" status is kept: only the backend can verify a community.
// Places from the public EcoVillage-map are "listed": shown, attributed, never verified until claimed.
export function mergeCommunities(dbNodes: Node[]): Node[] {
  const byId = new Map(dbNodes.map(n => [n.id, n]));
  const listed = new Map(ecovillage.nodes.map(n => [n.id, n]));
  const merged = communityRegistry.map(r => {
    const db = byId.get(r.id), l = listed.get(r.id);
    const base = db ? { ...db, ...r, status: db.status === 'verified' ? 'verified' : r.status } as Node : r;
    return l ? { ...base, lat: l.lat, lng: l.lng, listed: base.status !== 'verified', website: l.website ?? base.website, source_url: l.source, attribution: ecovillage.attribution } : base;
  });
  const own = new Set(communityRegistry.map(r => r.id));
  const extra: Node[] = ecovillage.nodes.filter(n => !own.has(n.id) && !byId.has(n.id)).map(n => ({
    id: n.id, name: n.name, lat: n.lat, lng: n.lng, region: n.region, status: 'concept', node_type: 'community', listed: true,
    website: n.website ?? undefined, source_url: n.source, attribution: ecovillage.attribution, stage: 'Listed · not verified',
  }));
  const onlineIds = new Set(onlineCommunities.map(n => n.id));
  return [...merged, ...dbNodes.filter(n => !own.has(n.id) && !onlineIds.has(n.id)), ...extra, ...placeOnRing(onlineCommunities)];
}
