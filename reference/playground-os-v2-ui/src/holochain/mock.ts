/**
 * A DHT in memory, so the globe runs in a plain browser tab.
 *
 * This is not a simulator — it does not gossip, sign, or hash anything. It is
 * the smallest thing that can stand behind `PlaygroundClient` and still behave
 * the way the DNA does in the four ways the UI can actually notice:
 *
 * - the same rules reject the same entries (`rules.ts`, the copy of `check_node`)
 * - an update keeps the original hash as the record's identity
 * - a delete makes a record disappear from the list
 * - only the author may update or delete their own record, and
 *   `get_my_projects` answers per agent
 *
 * Anything that depends on a conductor — real hashes, validation running on a
 * peer's machine, two conductors disagreeing — is not here and cannot be tested
 * here. That is what the two-agent `hc-spin` gate in `docs/plans/D1-done.md` is for.
 */
import { NotFoundError, RejectedError, type PlaygroundClient } from './client'
import { checkNode, checkProject } from './rules'
import { seedEntries } from '../seed/nodes'
import type { HashB64, Held, HeldNode, HeldProject, NodeEntry, ProjectEntry } from './types'

interface Stored<T> {
  entry: T
  author: string
  deleted: boolean
}

/** One shared DHT. Mint a client per agent, the way a conductor would. */
export class MockNetwork {
  private readonly nodes = new Map<HashB64, Stored<NodeEntry>>()
  private readonly projects = new Map<HashB64, Stored<ProjectEntry>>()
  private counter = 0

  /**
   * @param seed the nodes the network starts with, authored by `seedAuthor`
   */
  constructor(seed: NodeEntry[] = seedEntries(), seedAuthor = 'mock-agent') {
    for (const entry of seed) {
      const reason = checkNode(entry)
      if (reason !== null) {
        throw new Error(`a seed node breaks the DNA's rules: ${reason}`)
      }
      this.nodes.set(this.mint('node'), { entry, author: seedAuthor, deleted: false })
    }
  }

  /** A client that acts as this agent. */
  clientFor(agent: string): PlaygroundClient {
    return new MockClient(this, agent)
  }

  private mint(kind: 'node' | 'project'): HashB64 {
    this.counter += 1
    // Deliberately not hash-shaped: nothing should mistake this for a real one.
    return `mock-${kind}-${this.counter}`
  }

  /** @internal */
  create<T>(kind: 'node' | 'project', entry: T, author: string): Held<T> {
    const hash = this.mint(kind)
    this.store<T>(kind).set(hash, { entry, author, deleted: false })
    return { hash, entry }
  }

  /** @internal */
  read<T>(kind: 'node' | 'project', hash: HashB64): Stored<T> | null {
    const record = this.store<T>(kind).get(hash)
    if (record === undefined || record.deleted) return null
    return record
  }

  /** @internal */
  list<T>(kind: 'node' | 'project', author?: string): Array<Held<T>> {
    const held: Array<Held<T>> = []
    for (const [hash, record] of this.store<T>(kind)) {
      if (record.deleted) continue
      if (author !== undefined && record.author !== author) continue
      held.push({ hash, entry: record.entry })
    }
    return held
  }

  private store<T>(kind: 'node' | 'project'): Map<HashB64, Stored<T>> {
    const store = kind === 'node' ? this.nodes : this.projects
    return store as unknown as Map<HashB64, Stored<T>>
  }
}

class MockClient implements PlaygroundClient {
  readonly source = 'mock' as const

  constructor(
    private readonly network: MockNetwork,
    private readonly agent: string,
  ) {}

  async getAllNodes(): Promise<HeldNode[]> {
    return this.network.list<NodeEntry>('node')
  }

  async getNode(hash: HashB64): Promise<HeldNode | null> {
    const record = this.network.read<NodeEntry>('node', hash)
    return record === null ? null : { hash, entry: record.entry }
  }

  async createNode(node: NodeEntry): Promise<HeldNode> {
    this.refuseIfInvalid(checkNode(node))
    return this.network.create<NodeEntry>('node', node, this.agent)
  }

  async updateNode(hash: HashB64, node: NodeEntry): Promise<HeldNode> {
    this.refuseIfInvalid(checkNode(node))
    const record = this.mine<NodeEntry>('node', hash, 'node')
    record.entry = node
    return { hash, entry: node }
  }

  async deleteNode(hash: HashB64): Promise<void> {
    this.mine<NodeEntry>('node', hash, 'node').deleted = true
  }

  async getMyProjects(): Promise<HeldProject[]> {
    return this.network.list<ProjectEntry>('project', this.agent)
  }

  async getProject(hash: HashB64): Promise<HeldProject | null> {
    const record = this.network.read<ProjectEntry>('project', hash)
    return record === null ? null : { hash, entry: record.entry }
  }

  async createProject(project: ProjectEntry): Promise<HeldProject> {
    this.refuseIfInvalid(checkProject(project))
    return this.network.create<ProjectEntry>('project', project, this.agent)
  }

  async updateProject(hash: HashB64, project: ProjectEntry): Promise<HeldProject> {
    this.refuseIfInvalid(checkProject(project))
    const record = this.mine<ProjectEntry>('project', hash, 'project')
    record.entry = project
    return { hash, entry: project }
  }

  async deleteProject(hash: HashB64): Promise<void> {
    this.mine<ProjectEntry>('project', hash, 'project').deleted = true
  }

  async close(): Promise<void> {
    // Nothing is open.
  }

  private refuseIfInvalid(reason: string | null): void {
    if (reason !== null) throw new RejectedError(reason)
  }

  private mine<T>(kind: 'node' | 'project', hash: HashB64, what: string): Stored<T> {
    const record = this.network.read<T>(kind, hash)
    if (record === null) throw new NotFoundError(what)
    if (record.author !== this.agent) {
      throw new RejectedError(`only the ${what}'s author may change or delete it`)
    }
    return record
  }
}

/** One agent on a fresh network — what the browser uses in mock mode. */
export function createMockClient(agent = 'mock-agent'): PlaygroundClient {
  return new MockNetwork(seedEntries(), agent).clientFor(agent)
}
