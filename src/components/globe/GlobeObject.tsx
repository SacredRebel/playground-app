import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import type { Cluster } from '../../lib/playground/globe/cluster';
import { EarthSphere } from './EarthSphere';
import { CommunityArcs, type Link } from './CommunityArcs';
import { NodeMarker } from './NodeMarker';
import { ClusterLayer, type GlobeApi } from './ClusterLayer';

interface GlobeObjectProps {
  nodes: Node[];
  rotationSpeed?: number;
  nodeSize?: number;
  showConnections?: boolean;
  autoRotate?: boolean;
  still?: boolean;
  look?: 'night' | 'day' | 'minimal';
  accent?: string;
  onClusters(cs: Cluster[]): void;
  elements: MutableRefObject<Map<string, HTMLElement>>;
  api: MutableRefObject<GlobeApi | null>;
  onFocus(): void;
}

// Start with the Americas (and Lemuria) facing the camera.
const START_ROTATION = THREE.MathUtils.degToRad(12);

// Real links only: a place to the network it belongs to.
export function linksOf(nodes: Node[]): Link[] {
  const byId = new Map(nodes.map(n => [n.id, n]));
  return nodes.flatMap(n => { const p = n.parent && byId.get(n.parent); return p ? [[p, n] as Link] : []; });
}

export function GlobeObject({ nodes, rotationSpeed = 1, nodeSize = 5, showConnections = true, autoRotate = true, still = false, look, accent = '#d8b36a', onClusters, elements, api, onFocus }: GlobeObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const links = useMemo(() => linksOf(nodes), [nodes]);
  const hub = nodes.find(n => n.id === 'lemuria');

  useFrame((_, delta) => {
    if (groupRef.current && autoRotate && !still) groupRef.current.rotation.y += (rotationSpeed / 1000) * Math.min(delta * 60, 3);
  });

  return (
    <group ref={groupRef} rotation={[0, START_ROTATION, 0]}>
      <EarthSphere look={look} accent={accent} />
      {showConnections && links.length > 0 && <CommunityArcs links={links} still={still} accent={accent} />}
      {hub && <NodeMarker node={hub} size={nodeSize / 5} still={still} accent={accent} />}
      <ClusterLayer nodes={nodes} accent={accent} still={still} onClusters={onClusters} elements={elements} api={api} onFocus={onFocus} />
    </group>
  );
}
