/**
 * The same cases the Rust unit tests use, so the copy and the original can be
 * compared by reading them side by side. If one of these ever disagrees with
 * `cargo test`, this file is the one that is wrong — the DNA is the authority.
 */
import { describe, expect, it } from 'vitest'
import { checkNode, checkProject } from './rules'
import type { NodeEntry, ProjectEntry } from './types'

function node(overrides: Partial<NodeEntry> = {}): NodeEntry {
  return {
    name: 'Sulphur Mountain',
    description: 'The first community.',
    node_type: 'world',
    url: 'https://spatial-map.vercel.app',
    lat: 34.4331,
    lng: -119.1553,
    color: '#4fd1c5',
    atlas_community_id: null,
    ...overrides,
  }
}

function project(overrides: Partial<ProjectEntry> = {}): ProjectEntry {
  return {
    name: 'A mind map',
    description: 'Nodes and the lines between them.',
    nodes: '[]',
    connections: '[]',
    settings: '{}',
    ...overrides,
  }
}

describe('checkNode', () => {
  it('accepts a real node', () => {
    expect(checkNode(node())).toBeNull()
  })

  it('accepts the bare minimum', () => {
    expect(checkNode(node({ description: '', url: null, color: null }))).toBeNull()
  })

  it('needs a name', () => {
    expect(checkNode(node({ name: '   ' }))).toBe('a node needs a name')
  })

  it('caps the name', () => {
    expect(checkNode(node({ name: 'n'.repeat(201) }))).toMatch(/longer than 200/u)
    expect(checkNode(node({ name: 'n'.repeat(200) }))).toBeNull()
  })

  it('keeps coordinates on the globe', () => {
    for (const [lat, lng] of [
      [91, 0],
      [-91, 0],
      [0, 181],
      [0, -181],
    ] as const) {
      expect(checkNode(node({ lat, lng })), `${lat},${lng}`).not.toBeNull()
    }
    expect(checkNode(node({ lat: Number.NaN }))).not.toBeNull()
    expect(checkNode(node({ lat: -90, lng: 180 }))).toBeNull()
  })

  it('wants a slug for the type', () => {
    for (const bad of ['', '   ', 'World', 'a type']) {
      expect(checkNode(node({ node_type: bad })), bad).not.toBeNull()
    }
    for (const good of ['world', 'marketplace', 'quest-2', 'dao_node']) {
      expect(checkNode(node({ node_type: good })), good).toBeNull()
    }
  })

  it('wants a link or a route for the url', () => {
    for (const bad of ['', 'javascript:alert(1)', 'spatial-map.vercel.app']) {
      expect(checkNode(node({ url: bad })), bad).not.toBeNull()
    }
    for (const good of [
      '/worlds/sulphur-mountain',
      'http://localhost:5180',
      'https://spatial-map.vercel.app',
    ]) {
      expect(checkNode(node({ url: good })), good).toBeNull()
    }
  })

  it('wants hex for the colour', () => {
    for (const bad of ['4fd1c5', '#4fd1c', '#zzzzzz', 'teal']) {
      expect(checkNode(node({ color: bad })), bad).not.toBeNull()
    }
    for (const good of ['#4fc', '#4fd1c5', '#FFFFFF']) {
      expect(checkNode(node({ color: good })), good).toBeNull()
    }
  })

  it('counts characters the way Rust does', () => {
    // 200 emoji are 200 chars here and 200 chars in Rust, though they are 400
    // UTF-16 units and 800 bytes.
    expect(checkNode(node({ name: '🌍'.repeat(200) }))).toBeNull()
    expect(checkNode(node({ name: '🌍'.repeat(201) }))).not.toBeNull()
  })
})

describe('checkProject', () => {
  it('accepts a real project', () => {
    expect(checkProject(project())).toBeNull()
  })

  it('accepts empty canvases', () => {
    expect(checkProject(project({ nodes: '', connections: '', settings: '' }))).toBeNull()
  })

  it('needs a name', () => {
    expect(checkProject(project({ name: ' ' }))).toBe('a project needs a name')
  })

  it('insists the canvas is JSON', () => {
    expect(checkProject(project({ nodes: 'not json' }))).toBe('nodes must be valid JSON')
    expect(checkProject(project({ connections: '42' }))).toBe(
      'connections must be a JSON array or object',
    )
    expect(checkProject(project({ settings: '"a string"' }))).toBe(
      'settings must be a JSON array or object',
    )
    expect(checkProject(project({ settings: 'null' }))).toBe(
      'settings must be a JSON array or object',
    )
  })

  it('caps one payload and the three together', () => {
    const big = `["${'x'.repeat(200_001)}"]`
    expect(checkProject(project({ nodes: big }))).toMatch(/nodes is larger than/u)

    const each = `["${'x'.repeat(150_000)}"]`
    expect(checkProject(project({ nodes: each, connections: each, settings: each }))).toMatch(
      /larger than 400000 bytes in total/u,
    )
  })
})
