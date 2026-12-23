import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { OPENING, openingLeft, turnFactor } from '../../lib/playground/globe/turn';
import { view } from './groundView';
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
  /** Play the opening once: a gentle arrival into the slow turn. */
  opening?: boolean;
}

// Start with the Americas (and Lemuria) facing the camera.
const START_ROTATION = THREE.MathUtils.degToRad(12);
// Radians per frame at 60 frames a second and speed 1x: once round in about two and a half minutes.
const TURN = 0.0007;

// Real links only: a place to the network it belongs to.
export function linksOf(nodes: Node[]): Link[] {
  const byId = new Map(nodes.map(n => [n.id, n]));
  return nodes.flatMap(n => { const p = n.parent && byId.get(n.parent); return p ? [[p, n] as Link] : []; });
}

export function GlobeObject({ nodes, rotationSpeed = 1, nodeSize = 5, showConnections = true, autoRotate = true, still = false, look, accent = '#d8b36a', onClusters, elements, api, onFocus, onNear, onPlace, turn, opening = false }: GlobeObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const arrival = useRef(opening && !still ? 0 : OPENING.seconds);
  const start = useRef(START_ROTATION - OPENING.turn * openingLeft(arrival.current)).current;
  const links = useMemo(() => linksOf(nodes), [nodes]);
  const hub = nodes.find(n => n.id === 'lemuria');

  const orbit = useMemo(() => nodes.some(n => n.online) ? new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => new THREE.Vector3(ORBIT_RADIUS * Math.cos(i / 64 * Math.PI), 0, ORBIT_RADIUS * Math.sin(i / 64 * Math.PI)))) : null, [nodes]);
  useEffect(() => () => orbit?.dispose(), [orbit]);

  useFrame(({ camera }, delta) => {
    if (!groupRef.current) return;
    const t = turn?.current;
    if (arrival.current < OPENING.seconds) {
      // A touch or a flight ends the opening where it is.
      if (still || !t?.rest || t.last != null || view.mode !== 'orbit') arrival.current = OPENING.seconds;
      else {
        const before = openingLeft(arrival.current), left = openingLeft(arrival.current += Math.min(delta, 0.1));
        groupRef.current.rotation.y += (before - left) * OPENING.turn;
        camera.position.setLength(t.rest * (1 + left * OPENING.away));
      }
    }
    const k = turnFactor({ enabled: autoRotate, still, idleMs: t?.last == null ? Infinity : performance.now() - t.last, distance: camera.position.length(), restDistance: t?.rest ?? 0 });
    if (k) groupRef.current.rotation.y += rotationSpeed * TURN * Math.min(delta * 60, 3) * k;
  });

  return (
    <group ref={groupRef} rotation={[0, start, 0]}>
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
