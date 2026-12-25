import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Node } from '../../hooks/useNodes';
import { clusterByScreen, clusterSignature, type Cluster } from '../../lib/playground/globe/cluster';
import { clampLabel, placeOnline, type Name } from '../../lib/playground/globe/labels';
import { EARTH_RADIUS, hiddenByEarth, nodeVector } from './geo';
import { ringTint, sacredRingTexture } from './sacredRing';
import { CLOSE_ALT, closeLift } from './closeImagery';
import { outlinePoints, outlineTops } from './CommunityOutlines';
import { KM, extent, frameDist, ground, lookFor, view } from './groundView';
import { DOCK, dockWidth } from '../kit/dock';
import { closestAt, prefetchFirstLook } from './closeImagery';
import { latLngToVector3 } from './geo';
import { DRONE_TILT, depthPull, groundRadius, terrainVersion } from './terrain';

// flyTo: one flight all the way down to the place, framed on its land (fit: frame these places instead, to split a
// cluster). then: runs when it lands. back: fly out to the whole globe again.
// card: the place's card opens on landing, so frame the place in the space the card leaves free.
export type GlobeApi = { flyTo(id: string, opts?: { fit?: string[]; then?: () => void; card?: boolean }): void; atClosest(): boolean; back(): void };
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

// The part of the globe's view (canvas px) not under the search and filters, the buttons at the bottom, or a docked card.
function freeSpace(canvas: HTMLElement, card: boolean) {
  const r = canvas.getBoundingClientRect(), cover = document.querySelector('[data-globe-cover]')?.getBoundingClientRect();
  const f = { left: 8, right: r.width - 8, top: Math.max(8, (cover?.bottom ?? r.top) - r.top + 8), bottom: r.height - 96 };
  if (card && innerWidth < DOCK.narrowBelow) f.bottom = Math.min(f.bottom, r.height - Math.max(DOCK.peekMin, r.height * DOCK.peek / 100) - 8);
  else if (card) f.right = Math.min(f.right, r.width - dockWidth(r.width) - 16);
  // A tiny window (or a card covering almost all of it): fall back to the whole view rather than nothing.
  return f.right - f.left < 120 || f.bottom - f.top < 120 ? { left: 0, right: r.width, top: 0, bottom: r.height } : f;
}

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
  const material = useRef<THREE.PointsMaterial>(null);
  useEffect(() => { if (material.current) depthPull(material.current, 0.02); }, []);
  // The relief arrived: lights and labels move up onto the ground (the hills would hide them otherwise).
  const raised = useRef(0);
  const measured = useRef({ sig: '', half: new Map<string, number>() });
  const slid = useRef(new Map<string, { by: number; side: -1 | 0 | 1 }>());
  const signature = useRef(''), clusters = useRef<Cluster[]>([]), near = useRef<string | null>(null);
  const hereTick = useRef(0), mid = useRef<[number, number] | null>(null);
  const flight = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t: number } | null>(null);

  // Where a flight to this place lands: its lines (or these places, to split a cluster) framed in the free space.
  const landing = (node: Node, fit: string[] | undefined, card: boolean) => {
    const many = (fit ?? []).map(f => nodes.find(n => n.id === f && !n.online)).filter(Boolean) as Node[];
    const lines = outlinePoints.get(node.id);
    // A place without recorded lines is framed about 8 km across.
    const e = many.length > 1 ? extent(many.map(n => [n.lat, n.lng])) : lines ? extent(lines) : { lat: node.lat, lng: node.lng, radiusKm: 4 };
    const cam = camera as THREE.PerspectiveCamera, f = freeSpace(gl.domElement, card);
    const dist = Math.max(closestAt(e.lat, e.lng), frameDist(Math.max(e.radiusKm, 0.05) * (many.length > 1 ? 1.4 : 1), cam.fov, size.height, Math.min(f.right - f.left, f.bottom - f.top)));
    // A place with lines is landed on leaning over it (the drone view): the free space's middle lies further away on the ground.
    // Leaned over only where the land is wide enough to read from the side; a few acres are framed nearly from above.
    const tilt = lines && many.length < 2 ? DRONE_TILT * Math.min(1, (dist * KM) / 3) : 0;
    return { ...lookFor(e, (f.left + f.right) / 2 - size.width / 2, ((f.top + f.bottom) / 2 - size.height / 2) / Math.cos(tilt), dist, cam.fov, size.height), dist, heading: 0, tilt };
  };

  // A second after the globe appears, fetch the first-look picture of every place with property lines, so a flight lands on
  // a picture at once (on a slow link the satellite tiles take seconds; the plain globe showed meanwhile).
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const n of nodes) if (!n.online && outlinePoints.has(n.id)) {
        const s = landing(n, undefined, true);
        prefetchFirstLook(s.lat, s.lng, s.dist * KM, size.width, size.height, (camera as THREE.PerspectiveCamera).fov);
      }
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- landing reads the same inputs
  }, [nodes, size, camera]);

  useEffect(() => {
    api.current = {
      flyTo(id, { fit, then, card } = {}) {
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
        ground.fly(landing(nodes[i], fit, !!card), then);
      },
      back: () => ground.back(),
      atClosest: () => view.mode === 'ground' && view.dist <= closestAt(view.lat, view.lng) * 1.15,
    };
    return () => { api.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- landing reads the same inputs
  }, [api, nodes, local, camera, still, onFocus, size]);

  // A drag or a pinch takes over from the turn to an online community.
  useEffect(() => {
    const c = controls as unknown as THREE.EventDispatcher<{ start: object }> | null, stop = () => { flight.current = null; };
    c?.addEventListener('start', stop);
    return () => c?.removeEventListener('start', stop);
  }, [controls]);

  useFrame((_, delta) => {
    const f = flight.current;
    if (f) {
      f.t = Math.min(1, f.t + Math.min(delta, 0.1) / 1.8);
      const k = ease(f.t), len = THREE.MathUtils.lerp(f.from.length(), f.to.length(), k);
      camera.position.copy(f.from.clone().normalize().lerp(f.to.clone().normalize(), k).normalize().multiplyScalar(len));
      camera.lookAt(0, 0, 0); (controls as unknown as { update?: () => void } | null)?.update?.();
      if (f.t >= 1) flight.current = null;
    }
    if (!points.current) return;
    if (raised.current !== terrainVersion()) {
      raised.current = terrainVersion();
      const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
      nodes.forEach((n, i) => {
        if (n.online) return;
        const up = groundRadius(n.lat, n.lng) - EARTH_RADIUS + EARTH_RADIUS * 1.0012;
        local[i].setLength(up);
        pos.setXYZ(i, local[i].x, local[i].y, local[i].z);
        const t = tops[i];
        if (t) { const ll = outlineTops.get(n.id)!; t.setLength(groundRadius(ll[0], ll[1]) - EARTH_RADIUS + EARTH_RADIUS * 1.0012); }
      });
      pos.needsUpdate = true;
    }
    const alt = camera.position.length() - EARTH_RADIUS, close = alt < CLOSE_ALT, lift = closeLift(alt, EARTH_RADIUS * 0.0012) * THREE.MathUtils.clamp((alt - CLOSE_ALT * 0.7) / (CLOSE_ALT * 0.3), 0, 1);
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
      // Measured from the middle of the free space, so with a card docked "here" is the place framed beside it.
      if (!(hereTick.current++ % 20)) { const f = freeSpace(gl.domElement, Boolean(document.querySelector('[data-side-panel]'))); mid.current = [(f.left + f.right) / 2, (f.top + f.bottom) / 2]; }
      const [mx, my] = mid.current ?? [size.width / 2, size.height / 2];
      let best = (Math.min(size.width, size.height) * 0.22) ** 2;
      for (const p of screen) { const d = (p.x - mx) ** 2 + (p.y - my) ** 2 - p.rank; if (d < best) { best = d; here = p.id; } }
    }
    if (here !== near.current) { near.current = here; onNear?.(here); }
    const cs = [...clusterByScreen(screen, 130, 44), ...clusterByScreen(ring, 130, 44)], sig = clusterSignature(cs);
    clusters.current = cs;
    const ringIds = new Set(ring.map(p => p.id));
    if (sig !== signature.current) { signature.current = sig; onClusters(cs); }
    // Zoomed in, a label that slides behind the search and filters (marked data-globe-cover) is hidden until it comes clear.
    if (band.current.frame++ % 30 === 0) {
      const cover = document.querySelector('[data-globe-cover]'), canvas = gl.domElement.getBoundingClientRect();
      band.current.px = cover ? cover.getBoundingClientRect().bottom - canvas.top : 0;
    }
    const names: Name[] = []; // cs lists the ground first, so its names are placed before any online label
    for (const c of cs) {
      const el = elements.current.get(c.lead);
      if (!el) continue;
      const up = above.has(c.lead);
      // A name stays whole on screen: at the edge it slides along it instead of being cut. Zoomed in, a place's name stays on its place.
      let x = c.x, y = c.y;
      const online = ringIds.has(c.lead);
      // Measured again now and then: a bubble's text can change after its cluster does.
      if (sig !== measured.current.sig || band.current.frame % 30 === 1) measured.current = { sig, half: new Map() };
      const half = measured.current.half.get(c.lead) ?? el.offsetWidth / 2;
      if (half) measured.current.half.set(c.lead, half);
      if (alt >= NEAR_ALT || online) x = clampLabel(c.x, half, size.width);
      if (online) {
        const was = slid.current.get(c.lead), at = placeOnline({ x, y, half }, names, band.current.px + 16, size.height - 16, was?.side);
        const want = at.y - c.y;
        let by = still || !was || at.dot ? want : was.by + (want - was.by) * (1 - Math.exp(-Math.min(delta, 0.1) * 10));
        // It glides aside, but never across a ground name that has just come round.
        if (names.some(n => Math.abs(x - n.x) < half + n.half && Math.abs(c.y + by - n.y) < 32)) by = want;
        slid.current.set(c.lead, { by, side: at.side });
        y += by;
        if (at.dot) x = c.x; else names.push({ x, y: at.y, half });
        if ((el.dataset.dot === '1') !== at.dot) { if (at.dot) el.dataset.dot = '1'; else delete el.dataset.dot; }
      } else names.push({ x, y: up ? y - 19 : y, half });
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${up ? 'calc(-100% - 6px)' : '-50%'})`;
      const hide = alt < NEAR_ALT && c.y - (up ? 34 : 16) < band.current.px ? 'hidden' : '';
      if (el.style.visibility !== hide) el.style.visibility = hide;
      const dim = close ? '1' : '';
      if ((el.dataset.close ?? '') !== dim) { if (dim) el.dataset.close = dim; else delete el.dataset.close; }
    }
  });

  return (
    <points ref={points} geometry={geometry} raycast={() => null}>
      <pointsMaterial ref={material} map={sacredRingTexture()} color={tint} vertexColors size={22} sizeAttenuation={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}
