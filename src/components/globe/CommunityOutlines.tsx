import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import outlines from '../../data/community-outlines.json';
import { useRef } from 'react';
import { EARTH_RADIUS, latLngToVector3 } from './geo';
import { CLOSE_ALT, closeLift } from './closeImagery';
import { depthPull, groundRadius, useTerrainVersion } from './terrain';

// Recorded property lines (county parcel lines or survey) from the EcoVillage map, for the places on the globe.
// Only places with real line data get one; nothing is drawn for the rest. One draw call for all of them.
const LIFT = EARTH_RADIUS * 1.00012 - EARTH_RADIUS; // about 750 m over the ground far out, so the lines never sink into the sphere
// Close up the lines lie on the ground (3 m over it), cut into short pieces so they follow the relief.
const ON_GROUND = 0.003 / 2124, PIECE_KM = 0.03;
const SHOW_BELOW = 0.9, FULL_BELOW = 0.25; // camera height (globe units) where the lines fade in, and are fully drawn

// To hide one property's lines, add its id to "hide" in community-outlines.json.
const drawn = outlines.properties.filter(p => !(outlines.hide as string[]).includes(p.id));
export const outlineIds = new Set(drawn.map(p => p.id));
// The northernmost point of each outline: close up, a place's label sits just above its lines instead of on them.
// Every recorded point of each outline: a click on the place frames these.
export const outlinePoints = new Map(drawn.map(p => [p.id, p.lines.flat() as [number, number][]] as const));
// The property whose recorded lines enclose this point (even-odd rule over its joined points), or null.
export function outlineAt(lat: number, lng: number): string | null {
  for (const [id, pts] of outlinePoints) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ai, oi] = pts[i], [aj, oj] = pts[j];
      if ((ai > lat) !== (aj > lat) && lng < ((oj - oi) * (lat - ai)) / (aj - ai) + oi) inside = !inside;
    }
    if (inside) return id;
  }
  return null;
}
export const outlineTops = new Map(drawn.map(p => [p.id, p.lines.flat().reduce((a, b) => (b[0] > a[0] ? b : a))] as const));

export function CommunityOutlines({ nodes, accent }: { nodes: Node[]; accent: string }) {
  const terrain = useTerrainVersion();
  const geometry = useMemo(() => {
    const shown = new Set(nodes.map(n => n.id)), points: number[] = [];
    const at = (lat: number, lng: number) => latLngToVector3(lat, lng, groundRadius(lat, lng) + ON_GROUND);
    for (const p of drawn) {
      if (!shown.has(p.id)) continue;
      for (const line of p.lines) for (let i = 1; i < line.length; i++) {
        const [la0, lo0] = line[i - 1], [la1, lo1] = line[i];
        const km = Math.hypot(la1 - la0, (lo1 - lo0) * Math.cos((la0 * Math.PI) / 180)) * 111.2, pieces = Math.max(1, Math.ceil(km / PIECE_KM));
        let a = at(la0, lo0);
        for (let k = 1; k <= pieces; k++) {
          const b = at(la0 + ((la1 - la0) * k) / pieces, lo0 + ((lo1 - lo0) * k) / pieces);
          points.push(a.x, a.y, a.z, b.x, b.y, b.z);
          a = b;
        }
      }
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- terrain: rebuilt on the ground when the relief arrives
  }, [nodes, terrain]);
  const material = useMemo(() => depthPull(new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 0.016), []);
  useEffect(() => { material.color.set(accent).lerp(new THREE.Color('#fff2d0'), 0.35); }, [material, accent]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const lines = useRef<THREE.LineSegments>(null);
  useFrame(({ camera }) => {
    const alt = camera.position.length() - EARTH_RADIUS;
    // Far out the lines float 750 m up (as before); coming close they settle onto the ground.
    const lift = closeLift(alt, LIFT) * THREE.MathUtils.clamp((alt - CLOSE_ALT * 0.7) / (CLOSE_ALT * 0.3), 0, 1);
    lines.current?.scale.setScalar(1 + lift / EARTH_RADIUS);
    material.opacity = 0.95 * THREE.MathUtils.clamp((SHOW_BELOW - alt) / (SHOW_BELOW - FULL_BELOW), 0, 1);
    material.visible = material.opacity > 0.01;
  });

  return <lineSegments ref={lines} geometry={geometry} material={material} raycast={() => null} renderOrder={2} />;
}
