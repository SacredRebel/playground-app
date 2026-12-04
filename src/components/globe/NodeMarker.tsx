import { useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import { latLngToVector3 } from './geo';
import { sacredRingTexture } from './sacredRing';

const STATUS_COLOR = { verified: '#39846b', concept: '#4c7299', proposal: '#a97d3e', demo: '#777777' } as const;
const Z = new THREE.Vector3(0, 0, 1);
const world = new THREE.Vector3(), normal = new THREE.Vector3();

interface NodeMarkerProps {
  node: Node;
  places?: Node[]; // places inside this community (drawn as small lights at their real positions)
  onClick: (id: string) => void;
  size?: number;
  still?: boolean;
}

export function NodeMarker({ node, places = [], onClick, size = 1, still = false }: NodeMarkerProps) {
  const position = useMemo(() => latLngToVector3(node.lat, node.lng, 3.012), [node.lat, node.lng]);
  const quaternion = useMemo(() => new THREE.Quaternion().setFromUnitVectors(Z, position.clone().normalize()), [position]);
  const lights = useMemo(() => places.map(p => latLngToVector3(p.lat, p.lng, 3.016).sub(position).applyQuaternion(quaternion.clone().invert())), [places, position, quaternion]);
  const ring = useRef<THREE.Mesh>(null), label = useRef<HTMLDivElement>(null);
  const major = node.id === 'lemuria';
  const scale = (major ? 0.42 : 0.24) * size;

  useFrame(({ camera, clock }) => {
    if (ring.current && !still) {
      ring.current.rotation.z = clock.elapsedTime * 0.12;
      ring.current.scale.setScalar(scale * (1 + 0.04 * Math.sin(clock.elapsedTime * 1.6)));
    }
    const el = label.current?.parentElement;
    if (!el || !ring.current) return;
    ring.current.getWorldPosition(world); normal.copy(world).normalize();
    const facing = normal.dot(camera.position.clone().sub(world).normalize()) > 0.15;
    el.style.opacity = facing ? '1' : '0'; el.style.pointerEvents = facing ? 'auto' : 'none';
  });

  return (
    <group position={position} quaternion={quaternion}>
      <mesh ref={ring} scale={scale} onClick={e => { e.stopPropagation(); onClick(node.id); }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
        <planeGeometry />
        <meshBasicMaterial map={sacredRingTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {lights.map((p, i) => (
        <mesh key={places[i].id} position={p} raycast={() => null}>
          <circleGeometry args={[0.008 * size, 10]} />
          <meshBasicMaterial color="#FFE3A3" transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      <Html center position={[0, -scale * 0.62, 0]} zIndexRange={[20, 0]} style={{ transition: 'opacity .25s' }}>
        <div ref={label}>
          <button type="button" aria-label={`${node.name}, ${node.stage ?? node.status}. Open community card`}
            onClick={e => { e.stopPropagation(); onClick(node.id); }}
            className="whitespace-nowrap rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_60%,transparent)] bg-[color-mix(in_srgb,var(--pg-bg)_80%,transparent)] px-3 py-1 text-xs font-medium text-[var(--pg-text)] shadow-[0_0_14px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)] backdrop-blur-sm transition hover:bg-[var(--pg-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]">
            <span className={major ? 'text-sm font-semibold tracking-wide' : ''}>{node.name}</span>
            <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: STATUS_COLOR[node.status] }} aria-hidden />
            <span className="ml-1 text-[10px] uppercase tracking-wider text-[color-mix(in_srgb,var(--pg-accent)_80%,transparent)]">{node.status}</span>
          </button>
        </div>
      </Html>
    </group>
  );
}
