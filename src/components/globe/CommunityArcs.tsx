import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import { arcPoints, latLngToVector3 } from './geo';

const vertex = /* glsl */`attribute float t; varying float vT; void main(){ vT = t; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fragment = /* glsl */`
uniform float time; uniform vec3 tint; varying float vT;
void main(){
  float dash = step(0.45, fract(vT * 28.0 - time * 0.6));
  float ends = smoothstep(0.0, 0.06, vT) * smoothstep(1.0, 0.94, vT);
  float a = (0.28 + 0.72 * dash) * ends;
  gl_FragColor = vec4(tint * a, a);
}`;

export type Link = [Node, Node];

// Glowing dashed arcs, one per real link (a place inside a network, a shared membership). Never invented.
export function CommunityArcs({ links, still = false, accent = '#d8b36a' }: { links: Link[]; still?: boolean; accent?: string }) {
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { time: { value: 0 }, tint: { value: new THREE.Color() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), []);
  useEffect(() => { material.uniforms.tint.value.set(accent).lerp(new THREE.Color('#fff2d0'), 0.25); }, [material, accent]);
  const lines = useMemo(() => links.map(([a, b]) => {
    const points = arcPoints(latLngToVector3(a.lat, a.lng), latLngToVector3(b.lat, b.lng));
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    geometry.setAttribute('t', new THREE.Float32BufferAttribute(points.map((_, i) => i / (points.length - 1)), 1));
    return { id: a.id + '>' + b.id, line: new THREE.Line(geometry, material) };
  }), [links, material]);
  useEffect(() => () => { lines.forEach(l => l.line.geometry.dispose()); }, [lines]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }) => { if (!still) material.uniforms.time.value = clock.elapsedTime; });
  return <>{lines.map(l => <primitive key={l.id} object={l.line} />)}</>;
}
