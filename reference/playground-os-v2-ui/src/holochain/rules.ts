/**
 * The same rules the DNA enforces, checked before we ask the conductor.
 *
 * The DNA is the authority: these are hashed into it and a peer will reject
 * anything that breaks them. Repeating them here buys one thing — the person
 * typing gets told what is wrong in their own words, immediately, instead of a
 * WASM validation error a round trip later.
 *
 * They are a copy, so they can drift. The Rust originals are
 * `check_node` and `check_project` in
 * `dnas/playground/zomes/integrity/{nodes,projects}/src/lib.rs`,
 * and `rules.test.ts` holds the same cases as the Rust unit tests.
 */
import type { NodeEntry, ProjectEntry } from './types'

export const MAX_NAME_LEN = 200
export const MAX_DESCRIPTION_LEN = 4_000
export const MAX_NODE_TYPE_LEN = 40
export const MAX_URL_LEN = 2_000
export const MAX_JSON_BYTES = 200_000
export const MAX_TOTAL_JSON_BYTES = 400_000

/** The reason this node would be rejected, or `null` if it is fine. */
export function checkNode(node: NodeEntry): string | null {
  if (node.name.trim() === '') return 'a node needs a name'
  if (countChars(node.name) > MAX_NAME_LEN) {
    return `name is longer than ${MAX_NAME_LEN} characters`
  }
  if (countChars(node.description) > MAX_DESCRIPTION_LEN) {
    return `description is longer than ${MAX_DESCRIPTION_LEN} characters`
  }

  const nodeType = node.node_type.trim()
  if (nodeType === '') return 'a node needs a type'
  if (countChars(nodeType) > MAX_NODE_TYPE_LEN) {
    return `node_type is longer than ${MAX_NODE_TYPE_LEN} characters`
  }
  if (!/^[a-z0-9_-]+$/.test(nodeType)) {
    return 'node_type must be a lowercase slug (a-z, 0-9, - or _)'
  }

  if (!Number.isFinite(node.lat) || node.lat < -90 || node.lat > 90) {
    return 'lat must be a number between -90 and 90'
  }
  if (!Number.isFinite(node.lng) || node.lng < -180 || node.lng > 180) {
    return 'lng must be a number between -180 and 180'
  }

  if (node.url !== null) {
    const url = node.url.trim()
    if (url === '') return 'url is present but empty — leave it out instead'
    if (countChars(url) > MAX_URL_LEN) {
      return `url is longer than ${MAX_URL_LEN} characters`
    }
    const internalRoute = url.startsWith('/')
    const externalLink = url.startsWith('https://') || url.startsWith('http://')
    if (!internalRoute && !externalLink) {
      return 'url must start with https://, http:// or / for an internal route'
    }
  }

  if (node.color !== null && !isHexColor(node.color)) {
    return 'color must be a hex value such as #4fd1c5 or #4fc'
  }

  return null
}

/** The reason this project would be rejected, or `null` if it is fine. */
export function checkProject(project: ProjectEntry): string | null {
  if (project.name.trim() === '') return 'a project needs a name'
  if (countChars(project.name) > MAX_NAME_LEN) {
    return `name is longer than ${MAX_NAME_LEN} characters`
  }
  if (countChars(project.description) > MAX_DESCRIPTION_LEN) {
    return `description is longer than ${MAX_DESCRIPTION_LEN} characters`
  }

  const payloads: Array<[string, string]> = [
    ['nodes', project.nodes],
    ['connections', project.connections],
    ['settings', project.settings],
  ]
  let total = 0
  for (const [field, payload] of payloads) {
    const bytes = byteLength(payload)
    if (bytes > MAX_JSON_BYTES) {
      return `${field} is larger than ${MAX_JSON_BYTES} bytes`
    }
    total += bytes
    const reason = checkCanvasPayload(field, payload)
    if (reason !== null) return reason
  }
  if (total > MAX_TOTAL_JSON_BYTES) {
    return `the canvas is larger than ${MAX_TOTAL_JSON_BYTES} bytes in total`
  }

  return null
}

/** Empty, or JSON that is an array or an object — never a bare number or string. */
function checkCanvasPayload(field: string, payload: string): string | null {
  if (payload.trim() === '') return null
  let parsed: unknown
  try {
    parsed = JSON.parse(payload)
  } catch {
    return `${field} must be valid JSON`
  }
  if (parsed === null || typeof parsed !== 'object') {
    return `${field} must be a JSON array or object`
  }
  return null
}

/** `#rgb` or `#rrggbb`, the two forms the globe writes. */
export function isHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
}

/** Characters, not UTF-16 units — Rust counts `chars()`, so an emoji is one. */
function countChars(value: string): number {
  return [...value].length
}

/** Bytes, the way Rust counts a `String`'s length. */
function byteLength(value: string): number {
  return new TextEncoder().encode(value).length
}
