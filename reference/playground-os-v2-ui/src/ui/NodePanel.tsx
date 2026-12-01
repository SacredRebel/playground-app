/**
 * The side panel: every node in the list, and the selected one in full.
 *
 * It is also the part that works without WebGL, which is why the list lives
 * here and not inside the canvas.
 */
import { nodeDestination } from '../atlas'
import type { HeldNode } from '../holochain/types'

interface NodePanelProps {
  nodes: HeldNode[]
  selected: HeldNode | null
  onSelect: (hash: string) => void
  onSeed: (() => void) | null
  busy: boolean
}

export function NodePanel({ nodes, selected, onSelect, onSeed, busy }: NodePanelProps) {
  return (
    <aside className="panel">
      <h2>
        Nodes <span className="count">{nodes.length}</span>
      </h2>

      {nodes.length === 0 && (
        <p className="empty">
          This network has no nodes yet.
          {onSeed !== null && ' The seed list can put the first ones on the globe.'}
        </p>
      )}

      <ul className="node-list">
        {nodes.map((node) => (
          <li key={node.hash}>
            <button
              type="button"
              className={node.hash === selected?.hash ? 'node selected' : 'node'}
              onClick={() => onSelect(node.hash)}
            >
              <span className="dot" style={{ background: node.entry.color ?? '#4fd1c5' }} />
              <span className="node-name">{node.entry.name}</span>
              <span className="node-type">{node.entry.node_type}</span>
            </button>
          </li>
        ))}
      </ul>

      {selected !== null && <NodeDetail node={selected} />}

      {onSeed !== null && (
        <button type="button" className="seed" onClick={onSeed} disabled={busy}>
          {busy ? 'Writing…' : 'Write the seed nodes'}
        </button>
      )}
    </aside>
  )
}

function NodeDetail({ node }: { node: HeldNode }) {
  const { name, description, node_type: nodeType, lat, lng } = node.entry
  const destination = nodeDestination(node.entry)
  return (
    <section className="detail">
      <h3>{name}</h3>
      <p className="type">{nodeType}</p>
      {description !== '' && <p>{description}</p>}
      <p className="coords">
        {format(lat)}° {lat >= 0 ? 'N' : 'S'}, {format(Math.abs(lng))}° {lng >= 0 ? 'E' : 'W'}
      </p>
      {destination !== null && (
        <a
          className="visit"
          href={destination}
          target={destination.startsWith('/') ? '_self' : '_blank'}
          rel="noreferrer"
        >
          {destination.startsWith('/') ? `Go to ${destination}` : 'Open world ↗'}
        </a>
      )}
      <p className="hash" title="the action hash this node is known by">
        {node.hash}
      </p>
    </section>
  )
}

function format(value: number): string {
  return Math.abs(value).toFixed(4).replace(/\.?0+$/u, '')
}
