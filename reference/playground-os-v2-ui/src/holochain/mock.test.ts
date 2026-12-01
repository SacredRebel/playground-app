import { beforeEach, describe, expect, it } from 'vitest'
import { MockNetwork, createMockClient } from './mock'
import { NotFoundError, RejectedError, type PlaygroundClient } from './client'
import { SEED_NODES, seedEntries } from '../seed/nodes'
import type { NodeEntry } from './types'

const SULPHUR: NodeEntry = {
  name: 'Sulphur Mountain',
  description: 'The first community.',
  node_type: 'world',
  url: 'https://spatial-map.vercel.app',
  lat: 34.4331,
  lng: -119.1553,
  color: '#4fd1c5',
  atlas_community_id: null,
}

describe('the mock network', () => {
  let alice: PlaygroundClient
  let bob: PlaygroundClient

  beforeEach(() => {
    const network = new MockNetwork([], 'alice')
    alice = network.clientFor('alice')
    bob = network.clientFor('bob')
  })

  it('gives back what was written', async () => {
    const written = await alice.createNode(SULPHUR)
    expect(written.entry).toEqual(SULPHUR)
    expect(await alice.getNode(written.hash)).toEqual(written)
    expect(await alice.getAllNodes()).toHaveLength(1)
  })

  it('shows one agent the nodes another wrote', async () => {
    await alice.createNode(SULPHUR)
    expect(await bob.getAllNodes()).toHaveLength(1)
  })

  it('keeps the original hash as the identity across an update', async () => {
    const written = await alice.createNode(SULPHUR)
    const renamed = await alice.updateNode(written.hash, { ...SULPHUR, name: 'Sulphur' })

    expect(renamed.hash).toBe(written.hash)
    expect((await alice.getNode(written.hash))?.entry.name).toBe('Sulphur')
  })

  it('drops a deleted node out of the list', async () => {
    const written = await alice.createNode(SULPHUR)
    await alice.deleteNode(written.hash)

    expect(await alice.getNode(written.hash)).toBeNull()
    expect(await alice.getAllNodes()).toHaveLength(0)
  })

  it('lets only the author change or delete a node', async () => {
    const written = await alice.createNode(SULPHUR)

    await expect(bob.deleteNode(written.hash)).rejects.toThrow(RejectedError)
    await expect(bob.updateNode(written.hash, { ...SULPHUR, name: 'Bob was here' })).rejects.toThrow(
      /only the node's author/u,
    )
    expect((await alice.getNode(written.hash))?.entry.name).toBe('Sulphur Mountain')
  })

  it("refuses what the DNA would refuse, with the DNA's reason", async () => {
    await expect(alice.createNode({ ...SULPHUR, lat: 120 })).rejects.toThrow(
      'lat must be a number between -90 and 90',
    )
    await expect(alice.createNode({ ...SULPHUR, name: '' })).rejects.toThrow(RejectedError)
  })

  it('complains about a hash it has never seen', async () => {
    await expect(alice.deleteNode('mock-node-999')).rejects.toThrow(NotFoundError)
  })

  it("keeps each agent's projects to themselves", async () => {
    await alice.createProject({
      name: 'Alice’s map',
      description: '',
      nodes: '[]',
      connections: '[]',
      settings: '{}',
    })

    expect(await alice.getMyProjects()).toHaveLength(1)
    expect(await bob.getMyProjects()).toHaveLength(0)
  })
})

describe('the seeded mock the browser gets', () => {
  it('starts with every seed node on the globe', async () => {
    const client = createMockClient()
    const nodes = await client.getAllNodes()

    expect(nodes).toHaveLength(SEED_NODES.length)
    expect(nodes.map((node) => node.entry.name)).toContain('Sulphur Mountain')
    expect(client.source).toBe('mock')
  })

  it('refuses to seed a node the DNA would reject', () => {
    expect(() => new MockNetwork([{ ...SULPHUR, node_type: 'Not A Slug' }])).toThrow(
      /breaks the DNA's rules/u,
    )
  })

  it('offers the same entries the seed list holds', () => {
    expect(seedEntries()).toHaveLength(SEED_NODES.length)
    expect(seedEntries().every((entry) => !('slug' in entry))).toBe(true)
  })
})
