import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import { EarthSphere } from './EarthSphere';
import { CommunityArcs } from './CommunityArcs';
import { NodeMarker } from './NodeMarker';

interface GlobeObjectProps {
  onSelect: (id: string) => void;
  nodes: Node[];
  rotationSpeed?: number;
  nodeSize?: number;
  showConnections?: boolean;
  autoRotate?: boolean;
  still?: boolean;
  look?: 'night' | 'day' | 'minimal';
  accent?: string;
}

// Start with the Americas (and Lemuria) facing the camera.
const START_ROTATION = THREE.MathUtils.degToRad(12);

export function GlobeObject({ onSelect, nodes, rotationSpeed = 1, nodeSize = 5, showConnections = true, autoRotate = true, still = false, look, accent }: GlobeObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const top = useMemo(() => nodes.filter(n => !n.parent).slice(0, 100), [nodes]);
  const places = useMemo(() => nodes.filter(n => n.parent), [nodes]);

  useFrame((_, delta) => {
    if (groupRef.current && autoRotate && !still) groupRef.current.rotation.y += (rotationSpeed / 1000) * Math.min(delta * 60, 3);
  });

  return (
    <group ref={groupRef} rotation={[0, START_ROTATION, 0]}>
      <EarthSphere look={look} accent={accent} />
      {showConnections && <CommunityArcs nodes={top} still={still} />}
      {top.map(node => (
        <NodeMarker key={node.id} node={node} places={places.filter(p => p.parent === node.id)} onClick={onSelect} size={nodeSize / 5} still={still} />
      ))}
    </group>
  );
}
