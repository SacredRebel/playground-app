import { useMemo, useRef } from 'react';
import { closeFade, closeLift } from './closeImagery';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import { latLngToVector3 } from './geo';
import { ringTint, sacredRingTexture } from './sacredRing';

const Z = new THREE.Vector3(0, 0, 1);

// The hub's large turning sacred ring, laid flat on the ground (labels live in the DOM overlay).
export function NodeMarker({ node, size = 1, still = false, accent = '#d8b36a' }: { node: Node; size?: number; still?: boolean; accent?: string }) {
  const position = useMemo(() => latLngToVector3(node.lat, node.lng, 3.0036), [node.lat, node.lng]);
  const quaternion = useMemo(() => new THREE.Quaternion().setFromUnitVectors(Z, position.clone().normalize()), [position]);
  const ring = useRef<THREE.Mesh>(null);
  const scale = 0.42 * size;
  // About the same size on screen at every zoom, so close up it marks the place instead of filling the view.
  const place = useRef<THREE.Group>(null), mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock, camera }) => {
    if (!ring.current) return;
    const alt = camera.position.length() - 3;
    const lift = closeLift(alt, 0.0036);
    if (lift < 0.0036) place.current?.position.copy(position).setLength(3 + lift); else place.current?.position.copy(position);
    if (mat.current) mat.current.opacity = closeFade(alt);
    const s = Math.min(scale, (camera.position.length() - 3) * 0.06 * size);
    if (!still) ring.current.rotation.z = clock.elapsedTime * 0.12;
    ring.current.scale.setScalar(s * (still ? 1 : 1 + 0.04 * Math.sin(clock.elapsedTime * 1.6)));
  });
  return (
    <group ref={place} position={position} quaternion={quaternion}>
      <mesh ref={ring} scale={scale} raycast={() => null}>
        <planeGeometry />
        <meshBasicMaterial ref={mat} map={sacredRingTexture()} color={ringTint(accent)} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}
