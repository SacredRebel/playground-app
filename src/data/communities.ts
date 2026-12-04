import type { Node } from '../hooks/useNodes';
import ecovillage from './ecovillage-map.json';

// Static community registry (UI side), merged over the database nodes until the backend seeds them.
// Coordinates: the property centres in SacredRebel/EcoVillage-map (properties/*.js), public addresses.
// Status stays inside the database enum; `stage` is the honest label shown on the card.
export const LEMURIA_WORLDS_URL = 'https://lemuria-worlds.vercel.app';
export const LEMURIA_SITE_URL = 'https://lemuria.life';

export const communityRegistry: Node[] = [
  {
    id: 'lemuria', name: 'Lemuria', lat: 34.42419, lng: -119.212339, status: 'concept', region: 'north-america', node_type: 'network',
    stage: 'First official community · headquarters planned at Black Mountain Ranch',
    description: 'Lemuria is the first official community on Playground: a regenerative village network in the Ojai Valley, California, with its spatial worlds (the Sanctuary, the village and the seven worlds) in Lemuria Worlds.',
    url: LEMURIA_SITE_URL, officialUrl: LEMURIA_SITE_URL, worldsUrl: LEMURIA_WORLDS_URL,
    source_url: 'https://github.com/SacredRebel/EcoVillage-map',
  },
  {
    id: 'black-mountain-ranch', parent: 'lemuria', name: 'Black Mountain Ranch', lat: 34.42419, lng: -119.212339, status: 'proposal', region: 'north-america', node_type: 'property',
    stage: 'Future Lemuria headquarters · proposal (the ranch is on the market, not acquired)',
    description: '63 county parcels (about 3,380 recorded acres) on Ojai Santa Paula Road, Upper Ojai. The planned Lemuria headquarters.',
  },
  {
    id: 'sulphur-mountain', parent: 'lemuria', name: 'Sulphur Mountain Eco-Village', lat: 34.433086, lng: -119.155336, status: 'proposal', region: 'north-america', node_type: 'property',
    stage: 'Lemuria pilot · operating property, not yet verified on Playground',
    description: 'About 9.5 acres on Sulphur Mountain Road with a residence, barn and garage; the current home of the eco-village founding team.',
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

// Registry entries replace database rows with the same id (the database only has regional pins),
// but a database "verified" status is kept: only the backend can verify a community.
// Places from the public EcoVillage-map are "listed": shown, attributed, never verified until claimed.
export function mergeCommunities(dbNodes: Node[]): Node[] {
  const byId = new Map(dbNodes.map(n => [n.id, n]));
  const listed = new Map(ecovillage.nodes.map(n => [n.id, n]));
  const merged = communityRegistry.map(r => {
    const db = byId.get(r.id), l = listed.get(r.id);
    const base = db ? { ...db, ...r, status: db.status === 'verified' ? 'verified' : r.status } as Node : r;
    return l ? { ...base, lat: l.lat, lng: l.lng, listed: base.status !== 'verified', website: l.website ?? undefined, source_url: l.source, attribution: ecovillage.attribution } : base;
  });
  const own = new Set(communityRegistry.map(r => r.id));
  const extra: Node[] = ecovillage.nodes.filter(n => !own.has(n.id) && !byId.has(n.id)).map(n => ({
    id: n.id, name: n.name, lat: n.lat, lng: n.lng, region: n.region, status: 'concept', node_type: 'community', listed: true,
    website: n.website ?? undefined, source_url: n.source, attribution: ecovillage.attribution, stage: 'Listed · not verified',
  }));
  return [...merged, ...dbNodes.filter(n => !own.has(n.id)), ...extra];
}
