import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { turnFactor } from '../../lib/playground/globe/turn';
import { ORBIT_RADIUS } from './geo';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import type { Cluster } from '../../lib/playground/globe/cluster';
import { EarthSphere } from './EarthSphere';
import { CommunityArcs, type Link } from './CommunityArcs';
import { NodeMarker } from './NodeMarker';
import { ClusterLayer, type GlobeApi } from './ClusterLayer';
import { CommunityOutlines } from './CommunityOutlines';
import { CloseImagery } from './CloseImageryLayer';
import { CLOSE_IMAGERY } from './closeImagery';
import { GroundControls } from './GroundControls';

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
  onNear?(id: string | null): void;
  onPlace?(id: string): void;
  turn?: MutableRefObject<{ last: number | null; rest: number }>;
}

// Start with the Americas (and Lemuria) facing the camera.
const START_ROTATION = THREE.MathUtils.degToRad(12);

// Real links only: a place to the network it belongs to.
export function linksOf(nodes: Node[]): Link[] {
  const byId = new Map(nodes.map(n => [n.id, n]));
  return nodes.flatMap(n => { const p = n.parent && byId.get(n.parent); return p ? [[p, n] as Link] : []; });
}

export function GlobeObject({ nodes, rotationSpeed = 1, nodeSize = 5, showConnections = true, autoRotate = true, still = false, look, accent = '#d8b36a', onClusters, elements, api, onFocus, onNear, onPlace, turn }: GlobeObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const links = useMemo(() => linksOf(nodes), [nodes]);
  const hub = nodes.find(n => n.id === 'lemuria');

  const orbit = useMemo(() => nodes.some(n => n.online) ? new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => new THREE.Vector3(ORBIT_RADIUS * Math.cos(i / 64 * Math.PI), 0, ORBIT_RADIUS * Math.sin(i / 64 * Math.PI)))) : null, [nodes]);
  useEffect(() => () => orbit?.dispose(), [orbit]);

  useFrame(({ camera }, delta) => {
    if (!groupRef.current) return;
    const t = turn?.current;
    const k = turnFactor({ enabled: autoRotate, still, idleMs: t?.last == null ? Infinity : performance.now() - t.last, distance: camera.position.length(), restDistance: t?.rest ?? 0 });
    if (k) groupRef.current.rotation.y += (rotationSpeed / 1000) * Math.min(delta * 60, 3) * k;
  });

  return (
    <group ref={groupRef} rotation={[0, START_ROTATION, 0]}>
      <GroundControls turn={turn} still={still} onPlace={onPlace} />
      <EarthSphere look={look} accent={accent} />
      {CLOSE_IMAGERY.length > 0 && <CloseImagery />}
      {orbit && <lineLoop geometry={orbit} raycast={() => null}><lineBasicMaterial color={accent} transparent opacity={0.22} depthWrite={false} /></lineLoop>}
      {showConnections && links.length > 0 && <CommunityArcs links={links} still={still} accent={accent} />}
      {hub && <NodeMarker node={hub} size={nodeSize / 5} still={still} accent={accent} />}
      <CommunityOutlines nodes={nodes} accent={accent} />
      <ClusterLayer nodes={nodes} accent={accent} still={still} onClusters={onClusters} elements={elements} api={api} onFocus={onFocus} onNear={onNear} />
    </group>
  );
}
