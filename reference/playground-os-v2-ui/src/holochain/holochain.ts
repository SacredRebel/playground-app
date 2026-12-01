/**
 * The real client: `PlaygroundClient` over a conductor's app websocket.
 *
 * This module is loaded on demand (see `connect.ts`) so a browser in mock mode
 * never pulls the websocket code in at all.
 *
 * It holds no keys and no secrets. The conductor runs on the same machine as
 * the person using it, signs with their own key, and is reached over
 * `ws://127.0.0.1`. Anything that needs a key belongs in `bridge/`.
 */
import {
  AppWebsocket,
  encodeHashToBase64,
  decodeHashFromBase64,
  type Record as DhtRecord,
} from '@holochain/client'
import { decode } from '@msgpack/msgpack'
import { NotFoundError, RejectedError, type PlaygroundClient } from './client'
import type { HashB64, Held, HeldNode, HeldProject, NodeEntry, ProjectEntry } from './types'

/** The role in `workdir/happ.yaml`. One hApp, one DNA, two coordinator zomes. */
const ROLE = 'playground'
const NODES = 'nodes'
const PROJECTS = 'projects'

/**
 * Connect to the conductor this app was launched by.
 *
 * `AppWebsocket.connect()` with no arguments is the launcher and `hc-spin`
 * case: the environment hands over the app id, the port and the auth token.
 * Outside a launcher there is nothing to guess, so the failure is left to
 * surface rather than papered over with a default port.
 */
export async function connectHolochain(): Promise<PlaygroundClient> {
  const app = await AppWebsocket.connect()
  return new HolochainClient(app)
}

class HolochainClient implements PlaygroundClient {
  readonly source = 'holochain' as const

  constructor(private readonly app: AppWebsocket) {}

  async getAllNodes(): Promise<HeldNode[]> {
    const records = await this.call<DhtRecord[]>(NODES, 'get_all_nodes', null)
    return records.map((record) => held<NodeEntry>(record))
  }

  async getNode(hash: HashB64): Promise<HeldNode | null> {
    const record = await this.call<DhtRecord | null>(NODES, 'get_node', hashFrom(hash))
    // The hash the caller holds stays the identity, even when the DHT answered
    // with a later version that has an action hash of its own.
    return record === null ? null : { hash, entry: entryOf<NodeEntry>(record) }
  }

  async createNode(node: NodeEntry): Promise<HeldNode> {
    const record = await this.call<DhtRecord>(NODES, 'create_node', node)
    return held<NodeEntry>(record)
  }

  async updateNode(hash: HashB64, node: NodeEntry): Promise<HeldNode> {
    await this.call<DhtRecord>(NODES, 'update_node', {
      original_action_hash: hashFrom(hash),
      updated_node: node,
    })
    return { hash, entry: node }
  }

  async deleteNode(hash: HashB64): Promise<void> {
    await this.call<unknown>(NODES, 'delete_node', hashFrom(hash))
  }

  async getMyProjects(): Promise<HeldProject[]> {
    const records = await this.call<DhtRecord[]>(PROJECTS, 'get_my_projects', null)
    return records.map((record) => held<ProjectEntry>(record))
  }

  async getProject(hash: HashB64): Promise<HeldProject | null> {
    const record = await this.call<DhtRecord | null>(PROJECTS, 'get_project', hashFrom(hash))
    return record === null ? null : { hash, entry: entryOf<ProjectEntry>(record) }
  }

  async createProject(project: ProjectEntry): Promise<HeldProject> {
    const record = await this.call<DhtRecord>(PROJECTS, 'create_project', project)
    return held<ProjectEntry>(record)
  }

  async updateProject(hash: HashB64, project: ProjectEntry): Promise<HeldProject> {
    await this.call<DhtRecord>(PROJECTS, 'update_project', {
      original_action_hash: hashFrom(hash),
      updated_project: project,
    })
    return { hash, entry: project }
  }

  async deleteProject(hash: HashB64): Promise<void> {
    await this.call<unknown>(PROJECTS, 'delete_project', hashFrom(hash))
  }

  async close(): Promise<void> {
    await this.app.client.close()
  }

  private async call<T>(zome: string, fn: string, payload: unknown): Promise<T> {
    try {
      return await this.app.callZome({
        role_name: ROLE,
        zome_name: zome,
        fn_name: fn,
        payload,
      })
    } catch (cause) {
      throw translate(fn, cause)
    }
  }
}

/** A record, as the hash the DHT knows it by plus its decoded entry. */
function held<T>(record: DhtRecord): Held<T> {
  return {
    hash: encodeHashToBase64(record.signed_action.hashed.hash),
    entry: entryOf<T>(record),
  }
}

/**
 * The app entry inside a record, unpacked from msgpack.
 *
 * A record can hold an agent key, a capability or nothing at all; ours always
 * hold an app entry, so anything else means we are reading a record we did not
 * write and the honest answer is to say so rather than decode whatever it is.
 */
function entryOf<T>(record: DhtRecord): T {
  const entry = record.entry
  if (!('Present' in entry) || entry.Present.entry_type !== 'App') {
    throw new NotFoundError('an app entry on this record')
  }
  return decode(entry.Present.entry) as T
}

function hashFrom(hash: HashB64): Uint8Array {
  return decodeHashFromBase64(hash)
}

/**
 * Turn a conductor error into something the UI can say out loud.
 *
 * A rule the DNA enforces comes back as an `InvalidCommit` carrying the string
 * `check_node` or `check_project` returned, which is exactly the sentence we
 * want to show. Everything else is left alone — a network or conductor problem
 * is not the person's typing.
 */
function translate(fn: string, cause: unknown): Error {
  const message = cause instanceof Error ? cause.message : String(cause)
  const invalid = /InvalidCommit[^"]*"(?<reason>[^"]+)"/u.exec(message)
  const reason = invalid?.groups?.['reason']
  if (reason !== undefined) return new RejectedError(reason)
  return new Error(`${fn} failed: ${message}`, { cause })
}
