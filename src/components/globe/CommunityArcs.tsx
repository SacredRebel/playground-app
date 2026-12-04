import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import { arcPoints, latLngToVector3 } from './geo';

const vertex = /* glsl */`attribute float t; varying float vT; void main(){ vT = t; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fragment = /* glsl */`
uniform float time; varying float vT;
void main(){
  float dash = step(0.45, fract(vT * 28.0 - time * 0.6));
  float ends = smoothstep(0.0, 0.06, vT) * smoothstep(1.0, 0.94, vT);
  float a = (0.28 + 0.72 * dash) * ends;
  gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * a, a);
}`;

// Glowing dashed gold arcs from the hub community to every other top-level node.
export function CommunityArcs({ nodes, hubId = 'lemuria', still = false }: { nodes: Node[]; hubId?: string; still?: boolean }) {
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), []);
  const lines = useMemo(() => {
    const hub = nodes.find(n => n.id === hubId);
    if (!hub) return [];
    const a = latLngToVector3(hub.lat, hub.lng);
    return nodes.filter(n => n.id !== hubId).map(n => {
      const points = arcPoints(a, latLngToVector3(n.lat, n.lng));
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      geometry.setAttribute('t', new THREE.Float32BufferAttribute(points.map((_, i) => i / (points.length - 1)), 1));
      return { id: n.id, line: new THREE.Line(geometry, material) };
    });
  }, [nodes, hubId, material]);
  useEffect(() => () => { lines.forEach(l => l.line.geometry.dispose()); }, [lines]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }) => { if (!still) material.uniforms.time.value = clock.elapsedTime; });
  return <>{lines.map(l => <primitive key={l.id} object={l.line} />)}</>;
}
