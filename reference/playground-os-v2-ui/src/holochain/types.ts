/**
 * The shapes the DNA stores.
 *
 * These mirror the Rust structs in
 * `dnas/playground/zomes/integrity/{nodes,projects}/src/lib.rs` field for field.
 * If a field changes there, it changes here — msgpack matches on names, so a
 * mismatch is a runtime surprise rather than a compile error.
 */

/** A marker on the globe. Replaces v1's hardcoded `useNodes`. */
export interface NodeEntry {
  name: string
  description: string
  /** a lowercase slug: "world", "marketplace", "quest", "dao", "external" */
  node_type: string
  /** an external link (http/https) or an internal route starting with `/` */
  url: string | null
  lat: number
  lng: number
  /** `#rgb` or `#rrggbb` */
  color: string | null
  /**
   * The atlas's own community id (its list, at `/api/communities`) — never the
   * action hash above, which the atlas has no way to know. `null` until the
   * zome grows this field (waits on the Nix gate); the UI carries it already.
   */
  atlas_community_id: string | null
}

/** A mind-map canvas. Replaces v1's Supabase `projects` table. */
export interface ProjectEntry {
  name: string
  description: string
  /** JSON string: canvas nodes */
  nodes: string
  /** JSON string: canvas connections */
  connections: string
  /** JSON string: canvas settings */
  settings: string
}

/**
 * An action hash in its base64 form — the DHT gives us a `Uint8Array`, but the
 * UI needs something it can put in a React key, a URL and a `Map`.
 */
export type HashB64 = string

/** An entry plus the hash the DHT knows it by. */
export interface Held<T> {
  hash: HashB64
  entry: T
}

export type HeldNode = Held<NodeEntry>
export type HeldProject = Held<ProjectEntry>

/** Where the app's data is coming from, shown in the corner of the screen. */
export type Source = 'mock' | 'holochain'
