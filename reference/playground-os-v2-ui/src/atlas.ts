/**
 * Seam 4 — globe → atlas.
 *
 * The atlas owns community ids (its own list, at `/api/communities`) — the
 * globe never sends the node's Holochain action hash, which the atlas has no
 * way to know.
 */
const PRODUCTION_ATLAS_URL = 'https://eco-village-map.vercel.app'

export function atlasUrlFrom(env: string | undefined): string {
  const trimmed = env?.trim()
  if (trimmed === undefined || trimmed.length === 0) return PRODUCTION_ATLAS_URL
  return trimmed.replace(/\/$/u, '')
}

/** Build-time override: `NEXT_PUBLIC_ATLAS_URL`. Empty or unset → production. */
export const ATLAS_URL = atlasUrlFrom(import.meta.env['NEXT_PUBLIC_ATLAS_URL'])

export interface AtlasCamera {
  lng: number
  lat: number
  zoom: number
  bearing: number
  pitch: number
}

/**
 * `<ATLAS_URL>/?community=<id>`, with `&cam=<lng>,<lat>,<zoom>,<bearing>,<pitch>`
 * appended only when every camera number is finite — a partial camera is the
 * same as no camera, not a malformed one.
 */
export function atlasCommunityUrl(id: string, cam?: AtlasCamera): string {
  const base = `${ATLAS_URL}/?community=${encodeURIComponent(id)}`
  if (cam === undefined) return base
  const values = [cam.lng, cam.lat, cam.zoom, cam.bearing, cam.pitch]
  if (!values.every(Number.isFinite)) return base
  return `${base}&cam=${values.join(',')}`
}

/** The link a node offers a visitor: through the atlas if it carries a community id, its own `url` otherwise. */
export function nodeDestination(entry: {
  atlas_community_id: string | null
  url: string | null
}): string | null {
  const id = entry.atlas_community_id
  if (id !== null && id.trim() !== '') return atlasCommunityUrl(id)
  return entry.url
}
