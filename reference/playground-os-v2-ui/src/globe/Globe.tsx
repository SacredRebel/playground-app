/**
 * The globe: a sphere, a graticule, and one marker per node.
 *
 * There is no earth texture, and that is not an oversight. v1 carries
 * `public/textures/earth-day.jpg` and `earth-night.jpg`, both 112 bytes, both
 * containing an HTML comment that says the real image still has to be uploaded
 * by hand. Nothing in v1 ever loaded them — its globe draws a grid too. So the
 * grid is the design, not a placeholder: geometry cannot 404, weighs nothing,
 * and says what this is — a map of the platform, not of the planet.
 */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Line, LineBasicMaterial, Vector3, type Group } from 'three'
import type { HeldNode } from '../holochain/types'
import { NodeMarker } from './NodeMarker'
import { latLngToVector3, rotationFacing, shortestTurn } from './coords'

export const GLOBE_RADIUS = 1

interface GlobeProps {
  nodes: HeldNode[]
  selected: string | null
  onSelect: (hash: string) => void
  /** Radians per second while nothing is selected. Zero holds it still. */
  spin?: number
}

export function Globe({ nodes, selected, onSelect, spin = 0.05 }: GlobeProps) {
  const group = useRef<Group>(null)
  const focus = nodes.find((node) => node.hash === selected) ?? null

  useFrame((_state, delta) => {
    const globe = group.current
    if (globe === null) return

    // Idle, the globe turns. Once a node is selected it stops drifting and
    // comes round to face it — the alternative is watching what you just
    // clicked wander off behind the planet.
    if (focus === null) {
      globe.rotation.y += spin * delta
      return
    }

    const turn = shortestTurn(globe.rotation.y, rotationFacing(focus.entry.lng))
    globe.rotation.y += turn * Math.min(1, delta * 3)
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 48]} />
        <meshStandardMaterial color="#123449" roughness={0.85} metalness={0.05} />
      </mesh>
      <Graticule />
      {nodes.map((node) => (
        <NodeMarker
          key={node.hash}
          node={node}
          selected={node.hash === selected}
          onSelect={onSelect}
        />
      ))}
    </group>
  )
}

/**
 * Meridians and parallels, built as `THREE.Line` objects rather than `<line>`
 * elements — the JSX name collides with SVG's `line` and the collision is
 * worth avoiding more than the two extra lines of code cost.
 */
function Graticule({ meridians = 12, parallels = 7 }: { meridians?: number; parallels?: number }) {
  const lines = useMemo(() => {
    const radius = GLOBE_RADIUS * 1.002
    const material = new LineBasicMaterial({ color: '#4c8fae', transparent: true, opacity: 0.6 })
    const drawn: Line[] = []

    for (let m = 0; m < meridians; m += 1) {
      const lng = (360 / meridians) * m
      const points: Vector3[] = []
      for (let lat = -90; lat <= 90; lat += 3) points.push(latLngToVector3(lat, lng, radius))
      drawn.push(new Line(new BufferGeometry().setFromPoints(points), material))
    }

    for (let p = 1; p <= parallels; p += 1) {
      const lat = -90 + (180 / (parallels + 1)) * p
      const points: Vector3[] = []
      for (let lng = -180; lng <= 180; lng += 3) points.push(latLngToVector3(lat, lng, radius))
      drawn.push(new Line(new BufferGeometry().setFromPoints(points), material))
    }

    return drawn
  }, [meridians, parallels])

  return (
    <group>
      {lines.map((line) => (
        <primitive key={line.uuid} object={line} />
      ))}
    </group>
  )
}
