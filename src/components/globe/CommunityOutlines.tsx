import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import outlines from '../../data/community-outlines.json';
import { useRef } from 'react';
import { EARTH_RADIUS, latLngToVector3 } from './geo';
import { closeLift } from './closeImagery';

// Recorded property lines (county parcel lines or survey) from the EcoVillage map, for the places on the globe.
// Only places with real line data get one; nothing is drawn for the rest. One draw call for all of them.
const LIFT = EARTH_RADIUS * 1.00012; // about 750 m over the ground, so the lines never sink into the sphere
const SHOW_BELOW = 0.9, FULL_BELOW = 0.25; // camera height (globe units) where the lines fade in, and are fully drawn

// To hide one property's lines, add its id to "hide" in community-outlines.json.
const drawn = outlines.properties.filter(p => !(outlines.hide as string[]).includes(p.id));
export const outlineIds = new Set(drawn.map(p => p.id));
// The northernmost point of each outline: close up, a place's label sits just above its lines instead of on them.
// Every recorded point of each outline: a click on the place frames these.
export const outlinePoints = new Map(drawn.map(p => [p.id, p.lines.flat() as [number, number][]] as const));
export const outlineTops = new Map(drawn.map(p => [p.id, p.lines.flat().reduce((a, b) => (b[0] > a[0] ? b : a))] as const));

export function CommunityOutlines({ nodes, accent }: { nodes: Node[]; accent: string }) {
  const geometry = useMemo(() => {
    const shown = new Set(nodes.map(n => n.id)), points: number[] = [];
    for (const p of drawn) {
      if (!shown.has(p.id)) continue;
      for (const line of p.lines) for (let i = 1; i < line.length; i++) {
        const a = latLngToVector3(line[i - 1][0], line[i - 1][1], LIFT), b = latLngToVector3(line[i][0], line[i][1], LIFT);
        points.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  }, [nodes]);
  const material = useMemo(() => new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);
  useEffect(() => { material.color.set(accent).lerp(new THREE.Color('#fff2d0'), 0.35); }, [material, accent]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const lines = useRef<THREE.LineSegments>(null);
  useFrame(({ camera }) => {
    const alt = camera.position.length() - EARTH_RADIUS;
    const lift = closeLift(alt, LIFT - EARTH_RADIUS);
    lines.current?.scale.setScalar(lift < LIFT - EARTH_RADIUS ? (EARTH_RADIUS + lift) / LIFT : 1);
    material.opacity = 0.95 * THREE.MathUtils.clamp((SHOW_BELOW - alt) / (SHOW_BELOW - FULL_BELOW), 0, 1);
    material.visible = material.opacity > 0.01;
  });

  return <lineSegments ref={lines} geometry={geometry} material={material} raycast={() => null} renderOrder={2} />;
}
