/**
 * One node on the globe: a dot at its coordinates, a label when you point at it.
 *
 * The marker knows nothing about where its node came from — mock or DHT, it is
 * the same `HeldNode` — and it does not open anything itself. Clicking selects;
 * the panel decides what a link means.
 */
import { useMemo, useRef, useState } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import type { HeldNode } from '../holochain/types'
import { GLOBE_RADIUS } from './Globe'
import { facesCamera, latLngToVector3 } from './coords'

const DEFAULT_COLOR = '#4fd1c5'

interface NodeMarkerProps {
  node: HeldNode
  selected: boolean
  onSelect: (hash: string) => void
}

export function NodeMarker({ node, selected, onSelect }: NodeMarkerProps) {
  const [hovered, setHovered] = useState(false)
  const [inFront, setInFront] = useState(true)
  const anchor = useRef<Group>(null)
  const worldPoint = useRef(new Vector3())
  const { lat, lng, name, color } = node.entry

  const position = useMemo(
    () => latLngToVector3(lat, lng, GLOBE_RADIUS * 1.01),
    [lat, lng],
  )

  // The globe turns under the marker, so which side it is on is a question
  // about this frame, not about its coordinates.
  useFrame(({ camera }) => {
    if (anchor.current === null) return
    const facing = facesCamera(anchor.current.getWorldPosition(worldPoint.current), camera.position)
    if (facing !== inFront) setInFront(facing)
  })

  const scale = selected ? 1.9 : hovered ? 1.5 : 1
  const tint = color ?? DEFAULT_COLOR

  return (
    <group ref={anchor} position={position}>
      <mesh
        scale={scale}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
        onClick={(event) => {
          event.stopPropagation()
          onSelect(node.hash)
        }}
      >
        <sphereGeometry args={[0.018, 16, 16]} />
        <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={selected ? 1.4 : 0.7} />
      </mesh>

      {(hovered || selected) && inFront && (
        <Html center distanceFactor={2.4} position={[0, 0.06, 0]} style={{ pointerEvents: 'none' }}>
          <span className="marker-label">{name}</span>
        </Html>
      )}
    </group>
  )
}
