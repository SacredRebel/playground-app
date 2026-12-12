import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import { clusterByScreen, clusterSignature, type Cluster } from '../../lib/playground/globe/cluster';
import { EARTH_RADIUS, hiddenByEarth, nodeVector } from './geo';
import { ringTint, sacredRingTexture } from './sacredRing';
import { CLOSE_ALT, closeLift } from './closeImagery';
import { outlinePoints, outlineTops } from './CommunityOutlines';
import { extent, frameDist, ground, view } from './groundView';
import { closestAt } from './closeImagery';
import { latLngToVector3 } from './geo';

// flyTo: one flight all the way down to the place, framed on its land (fit: frame these places instead, to split a
// cluster). then: runs when it lands. back: fly out to the whole globe again.
export type GlobeApi = { flyTo(id: string, opts?: { fit?: string[]; then?: () => void }): void; atClosest(): boolean; back(): void };
export const nodeRank = (n: Node) => (n.id === 'lemuria' ? 100 : 0) + ({ verified: 40, concept: 20, proposal: 15, demo: 0 }[n.status] ?? 0) - (n.listed ? 5 : 0) - (n.parent ? 3 : 0);

export const MIN_ALT = 0.025; // camera height above the ground (globe units) at the closest zoom
const world = new THREE.Vector3(), toCam = new THREE.Vector3(), ndc = new THREE.Vector3();
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

interface Props {
  nodes: Node[];
  accent: string;
  still: boolean;
  onClusters(cs: Cluster[]): void;
  elements: MutableRefObject<Map<string, HTMLElement>>;
  api: MutableRefObject<GlobeApi | null>;
  onFocus(): void;
  onNear?(id: string | null): void;
}

// All community lights as one points layer, clustered in screen space; the DOM bubbles follow by direct writes.
// Below this camera height the place nearest the middle of the view is offered as "here" (see Globe3D).
export const NEAR_ALT = 0.6;

export function ClusterLayer({ nodes, accent, still, onClusters, elements, api, onFocus, onNear }: Props) {
  const points = useRef<THREE.Points>(null);
  const { camera, size, controls, gl } = useThree();
  const local = useMemo(() => nodes.map(n => nodeVector(n, EARTH_RADIUS * 1.0012)), [nodes]);
  // Close up, a place with property lines is labelled just above its northern line, not on top of the lines.
  const tops = useMemo(() => nodes.map(n => { const t = !n.online && outlineTops.get(n.id); return t ? latLngToVector3(t[0], t[1], EARTH_RADIUS * 1.0012) : null; }), [nodes]);
  const band = useRef({ px: 0, frame: 0 });
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(local.flatMap(v => [v.x, v.y, v.z]), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(nodes.flatMap(n => (n.listed ? [0.62, 0.62, 0.62] : [1, 1, 1])), 3));
    return g;
  }, [local, nodes]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const tint = useMemo(() => ringTint(accent), [accent]);
  const signature = useRef(''), clusters = useRef<Cluster[]>([]), near = useRef<string | null>(null);
  const flight = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t: number } | null>(null);

  useEffect(() => {
    api.current = {
      flyTo(id, { fit, then } = {}) {
        const i = nodes.findIndex(n => n.id === id);
        if (i < 0 || !points.current) return;
        onFocus();
        if (nodes[i].online) {
          // A place on the satellite ring has no land: turn it to the front, as before.
          const dir = local[i].clone().applyMatrix4(points.current.matrixWorld).normalize();
          const alt = camera.position.length() - EARTH_RADIUS, to = dir.multiplyScalar(EARTH_RADIUS + Math.min(alt, EARTH_RADIUS * 0.9));
          if (still) { camera.position.copy(to); camera.lookAt(0, 0, 0); } else flight.current = { from: camera.position.clone(), to, t: 0 };
          then?.();
          return;
        }
        const many = (fit ?? []).map(f => nodes.find(n => n.id === f && !n.online)).filter(Boolean) as Node[];
        const lines = outlinePoints.get(id);
        // A place without recorded lines is framed about 8 km across.
        const e = many.length > 1 ? extent(many.map(n => [n.lat, n.lng])) : lines ? extent(lines) : { lat: nodes[i].lat, lng: nodes[i].lng, radiusKm: 4 };
        const cam = camera as THREE.PerspectiveCamera;
        const dist = Math.max(closestAt(e.lat, e.lng), frameDist(Math.max(e.radiusKm, 0.05) * (many.length > 1 ? 1.4 : 1), cam.fov, size.width / size.height));
        ground.fly({ lat: e.lat, lng: e.lng, dist, heading: 0, tilt: 0 }, then);
      },
      back: () => ground.back(),
      atClosest: () => view.mode === 'ground' && view.dist <= closestAt(view.lat, view.lng) * 1.15,
    };
    return () => { api.current = null; };
  }, [api, nodes, local, camera, still, onFocus, size]);

  useFrame((_, delta) => {
    const f = flight.current;
    if (f) {
      f.t = Math.min(1, f.t + delta / 0.9);
      const k = ease(f.t), len = THREE.MathUtils.lerp(f.from.length(), f.to.length(), k);
      camera.position.copy(f.from.clone().normalize().lerp(f.to.clone().normalize(), k).normalize().multiplyScalar(len));
      camera.lookAt(0, 0, 0); (controls as unknown as { update?: () => void } | null)?.update?.();
      if (f.t >= 1) flight.current = null;
    }
    if (!points.current) return;
    const alt = camera.position.length() - EARTH_RADIUS, close = alt < CLOSE_ALT, lift = closeLift(alt, EARTH_RADIUS * 0.0012);
    points.current.scale.setScalar(lift < EARTH_RADIUS * 0.0012 ? (EARTH_RADIUS + lift) / (EARTH_RADIUS * 1.0012) : 1);
    points.current.updateWorldMatrix(true, false);
    const m = points.current.matrixWorld;
    const screen = [], ring = [], above = new Set<string>();
    for (let i = 0; i < nodes.length; i++) {
      const top = close ? tops[i] : null;
      if (top) above.add(nodes[i].id);
      world.copy(top ?? local[i]).applyMatrix4(m);
      toCam.copy(camera.position).sub(world).normalize();
      if (nodes[i].online ? hiddenByEarth(camera.position, world) : world.dot(toCam) / world.length() < 0.12) continue; // behind the Earth
      ndc.copy(world).project(camera);
      if (Math.abs(ndc.x) > 1.1 || Math.abs(ndc.y) > 1.1) continue;
      (nodes[i].online ? ring : screen).push({ id: nodes[i].id, x: (ndc.x + 1) * 0.5 * size.width, y: (1 - ndc.y) * 0.5 * size.height, rank: nodeRank(nodes[i]) });
    }
    // An online community floats on the ring and never hides a place on the ground (or the other way round).
    // Zoomed in: the place on the ground nearest the middle of the view, if it is close to the middle.
    let here: string | null = null;
    if (onNear && camera.position.length() - EARTH_RADIUS < NEAR_ALT) {
      let best = (Math.min(size.width, size.height) * 0.22) ** 2;
      for (const p of screen) { const d = (p.x - size.width / 2) ** 2 + (p.y - size.height / 2) ** 2 - p.rank; if (d < best) { best = d; here = p.id; } }
    }
    if (here !== near.current) { near.current = here; onNear?.(here); }
    const cs = [...clusterByScreen(screen, 130, 30), ...clusterByScreen(ring, 130, 30)], sig = clusterSignature(cs);
    clusters.current = cs;
    if (sig !== signature.current) { signature.current = sig; onClusters(cs); }
    // Zoomed in, a label that slides behind the search and filters (marked data-globe-cover) is hidden until it comes clear.
    if (alt < NEAR_ALT && band.current.frame++ % 30 === 0) {
      const cover = document.querySelector('[data-globe-cover]'), canvas = gl.domElement.getBoundingClientRect();
      band.current.px = cover ? cover.getBoundingClientRect().bottom - canvas.top : 0;
    }
    for (const c of cs) {
      const el = elements.current.get(c.lead);
      if (!el) continue;
      const up = above.has(c.lead);
      el.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px) translate(-50%, ${up ? 'calc(-100% - 6px)' : '-50%'})`;
      const hide = alt < NEAR_ALT && c.y - (up ? 34 : 16) < band.current.px ? 'hidden' : '';
      if (el.style.visibility !== hide) el.style.visibility = hide;
      const dim = close ? '1' : '';
      if ((el.dataset.close ?? '') !== dim) { if (dim) el.dataset.close = dim; else delete el.dataset.close; }
    }
  });

  return (
    <points ref={points} geometry={geometry} raycast={() => null}>
      <pointsMaterial map={sacredRingTexture()} color={tint} vertexColors size={22} sizeAttenuation={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}
