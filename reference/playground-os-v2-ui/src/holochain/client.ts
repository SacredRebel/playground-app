/**
 * The one interface the UI talks to.
 *
 * Both implementations satisfy it: `createMockClient` (in memory, for a browser
 * with no conductor behind it) and `connectHolochain` (the real DHT). Nothing
 * in `src/globe` or `src/ui` may import either one directly — they take a
 * `PlaygroundClient` and cannot tell which they were handed. That is what makes
 * the mock worth having: if the UI can tell, the mock has stopped proving
 * anything.
 *
 * Every method maps to a zome function one for one:
 *
 * | here              | zome              | function                        |
 * |-------------------|-------------------|---------------------------------|
 * | `getAllNodes`     | `nodes`           | `get_all_nodes`                 |
 * | `getNode`         | `nodes`           | `get_node`                      |
 * | `createNode`      | `nodes`           | `create_node`                   |
 * | `updateNode`      | `nodes`           | `update_node`                   |
 * | `deleteNode`      | `nodes`           | `delete_node`                   |
 * | `getMyProjects`   | `projects`        | `get_my_projects`               |
 * | `getProject`      | `projects`        | `get_project`                   |
 * | `createProject`   | `projects`        | `create_project`                |
 * | `updateProject`   | `projects`        | `update_project`                |
 * | `deleteProject`   | `projects`        | `delete_project`                |
 */
import type { HashB64, HeldNode, HeldProject, NodeEntry, ProjectEntry, Source } from './types'

export interface PlaygroundClient {
  /** Where this data comes from. The UI shows it, so nobody mistakes one for the other. */
  readonly source: Source

  getAllNodes(): Promise<HeldNode[]>
  getNode(hash: HashB64): Promise<HeldNode | null>
  createNode(node: NodeEntry): Promise<HeldNode>
  /**
   * The hash stays the node's identity across updates.
   *
   * The DHT gives an update its own action hash, but `get_node` resolves the
   * *original* hash to the latest version, so that original is what the UI
   * holds on to. Passing an update's hash back in would ask the DHT a question
   * about a record nothing links to.
   */
  updateNode(hash: HashB64, node: NodeEntry): Promise<HeldNode>
  deleteNode(hash: HashB64): Promise<void>

  getMyProjects(): Promise<HeldProject[]>
  getProject(hash: HashB64): Promise<HeldProject | null>
  createProject(project: ProjectEntry): Promise<HeldProject>
  /** As with `updateNode`, the original hash stays the project's identity. */
  updateProject(hash: HashB64, project: ProjectEntry): Promise<HeldProject>
  deleteProject(hash: HashB64): Promise<void>

  /** Close the websocket. The mock has nothing to close and returns at once. */
  close(): Promise<void>
}

/** Thrown when a rule the DNA enforces was broken. The message is the reason. */
export class RejectedError extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'RejectedError'
  }
}

/** Thrown when a hash the caller holds is not (or no longer) in the DHT. */
export class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} not found`)
    this.name = 'NotFoundError'
  }
}
