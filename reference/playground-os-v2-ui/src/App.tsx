/**
 * The globe app.
 *
 * One rule holds this together: everything below this file takes a
 * `PlaygroundClient` and cannot tell whether it is talking to a conductor or to
 * the mock. This is the only place that decides, and it decides once.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import { Globe } from './globe/Globe'
import { NodePanel } from './ui/NodePanel'
import { MindPanel } from './ui/MindPanel'
import { SourceBadge } from './ui/SourceBadge'
import { CanvasBoundary } from './ui/CanvasBoundary'
import { connect, modeFrom, type Connection } from './holochain/connect'
import { seedEntries } from './seed/nodes'
import type { HeldNode } from './holochain/types'

export function App() {
  const [connection, setConnection] = useState<Connection | null>(null)
  const [nodes, setNodes] = useState<HeldNode[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    // Public default is 'mock': 'auto' (connect.ts's own default when nothing says otherwise)
    // always tries the real conductor first, which means always fetching the Holochain client
    // chunk (274 kB gzipped) before falling back — real cost for a visitor who was never going to
    // have a conductor running. ?mode=auto or ?mode=holochain still ask for the real thing.
    // F, 7 Oct, the speed step (QUEUE.md: "take the Holochain client out of the public bundle").
    const mode = modeFrom(window.location.search, import.meta.env['VITE_HC_MODE'] ?? 'mock')

    connect(mode)
      .then(async (made) => {
        const found = await made.client.getAllNodes()
        if (!live) {
          await made.client.close()
          return
        }
        setConnection(made)
        setNodes(found)
      })
      .catch((cause: unknown) => {
        if (live) setProblem(cause instanceof Error ? cause.message : String(cause))
      })

    return () => {
      live = false
    }
  }, [])

  const seed = useCallback(async () => {
    if (connection === null) return
    setBusy(true)
    setProblem(null)
    try {
      for (const entry of seedEntries()) {
        await connection.client.createNode(entry)
      }
      setNodes(await connection.client.getAllNodes())
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }, [connection])

  const selectedNode = useMemo(
    () => nodes.find((node) => node.hash === selected) ?? null,
    [nodes, selected],
  )

  if (connection === null) {
    return (
      <main className="loading">
        <p>{problem ?? 'Looking for a conductor…'}</p>
      </main>
    )
  }

  return (
    <div className="app">
      <header>
        <h1>Playground</h1>
        <SourceBadge
          source={connection.client.source}
          fellBackBecause={connection.fellBackBecause}
        />
      </header>

      <div className="stage">
        <CanvasBoundary>
          <Canvas camera={{ position: [0, 0.6, 2.8], fov: 45 }}>
            <color attach="background" args={['#04080f']} />
            <ambientLight intensity={1.1} />
            <hemisphereLight args={['#2f7d9a', '#04080f', 0.9]} />
            <directionalLight position={[3, 2, 4]} intensity={1.4} />
            <Stars radius={40} depth={30} count={1200} factor={2} fade />
            <Globe nodes={nodes} selected={selected} onSelect={setSelected} />
            <OrbitControls enablePan={false} minDistance={1.6} maxDistance={6} />
          </Canvas>
        </CanvasBoundary>

        <div className="sidebar">
          <NodePanel
            nodes={nodes}
            selected={selectedNode}
            onSelect={setSelected}
            onSeed={nodes.length === 0 ? seed : null}
            busy={busy}
          />
          <MindPanel />
        </div>
      </div>

      {problem !== null && <p className="problem">{problem}</p>}
    </div>
  )
}
