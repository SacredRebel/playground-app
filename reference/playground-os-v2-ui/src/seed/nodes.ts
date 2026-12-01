/**
 * The markers the globe starts with.
 *
 * In mock mode these fill the in-memory DHT so the globe has something to show.
 * Against a real conductor they are what `seedNodes` writes into an empty
 * network the first time somebody opens it — after that the DHT is the list and
 * this file is only history.
 *
 * Carried over from v1's `DEFAULT_NODES` in `playground-cosmos-view`
 * (`src/hooks/useNodes.ts`), with two changes:
 *
 * 1. **Sulphur Mountain is on the globe.** v1 had no marker for the walkable
 *    world at all — the only external marker was lemuria.life — so the one
 *    place you can actually walk into was the one place the globe would not
 *    take you. It is now a node of its own at the real coordinates.
 * 2. `id` is gone. A node's identity is the action hash the DHT gives it, not a
 *    string we chose; `slug` is kept only so a route can name a marker.
 *
 * Still crooked, deliberately: several v1 markers point at routes that do not
 * match their names (`Learn To Play` → `/worlds`, `Marketplace` → `/invest`,
 * `Store` → `/wallet`, `quests` → `/tools`). Those routes are what v1 ships, so
 * they stay until the pages behind them are migrated and we know what each one
 * should be. Re-pointing them here would only trade a wrong label for a dead link.
 */
import type { NodeEntry } from '../holochain/types'

export interface SeedNode extends NodeEntry {
  /** A stable name for this marker in a URL. Not its DHT identity. */
  slug: string
}

export const SEED_NODES: SeedNode[] = [
  {
    slug: 'sulphur-mountain',
    name: 'Sulphur Mountain',
    description: 'The first community — the walkable world.',
    node_type: 'world',
    url: 'https://spatial-map.vercel.app',
    lat: 34.4331,
    lng: -119.1553,
    color: '#4fd1c5',
    atlas_community_id: 'sulphur-mountain',
  },
  {
    slug: 'lemuria',
    name: 'lemuria.life',
    description: 'Lemuria community world',
    node_type: 'external',
    url: 'https://lemuria.life',
    lat: -15.0,
    lng: 170.0,
    color: '#a78bfa',
    atlas_community_id: null,
  },
  {
    slug: 'quests',
    name: 'quests',
    description: 'Quests and challenges',
    node_type: 'quest',
    url: '/tools',
    lat: 52.0,
    lng: -5.0,
    color: '#fbbf24',
    atlas_community_id: null,
  },
  {
    slug: 'learn',
    name: 'Learn To Play',
    description: 'Onboarding and tutorials',
    node_type: 'guide',
    url: '/worlds',
    lat: 35.0,
    lng: -100.0,
    color: '#fbbf24',
    atlas_community_id: null,
  },
  {
    slug: 'worlds',
    name: 'worlds',
    description: 'Virtual worlds directory',
    node_type: 'world',
    url: '/worlds',
    lat: 10.0,
    lng: -150.0,
    color: '#4fd1c5',
    atlas_community_id: null,
  },
  {
    slug: 'marketmap',
    name: 'Marketplace',
    description: 'Marketplace (demo)',
    node_type: 'marketplace',
    url: '/invest',
    lat: 65.0,
    lng: 20.0,
    color: '#60a5fa',
    atlas_community_id: null,
  },
  {
    slug: 'create-plus',
    name: 'create+',
    description: 'Create and connect',
    node_type: 'studio',
    url: '/create',
    lat: 35.0,
    lng: 140.0,
    color: '#f472b6',
    atlas_community_id: null,
  },
  {
    slug: 'playground-maps',
    name: 'Playground Maps',
    description: 'Project mind maps',
    node_type: 'canvas',
    url: '/projects',
    lat: -35.0,
    lng: 60.0,
    color: '#f472b6',
    atlas_community_id: null,
  },
  {
    slug: 'store',
    name: 'Store',
    description: 'Store and assets (demo)',
    node_type: 'store',
    url: '/wallet',
    lat: 25.0,
    lng: 80.0,
    color: '#60a5fa',
    atlas_community_id: null,
  },
  {
    slug: 'dao01',
    name: 'DAO Project 01',
    description: 'DAO community project',
    node_type: 'dao',
    url: '/zomes',
    lat: -55.0,
    lng: -70.0,
    color: '#a78bfa',
    atlas_community_id: null,
  },
]

/** The seed list without the fields the DHT does not store. */
export function seedEntries(): NodeEntry[] {
  return SEED_NODES.map(({ slug: _slug, ...entry }) => entry)
}
