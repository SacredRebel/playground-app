import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EARTH_RADIUS, latLngToVector3 } from './geo';
import { view } from './groundView';
import { CLOSE_ALT, CLOSE_IMAGERY, SOURCES, imageryDown, useImageryCredit, setImageryCredit, tileLat, tileLng, tileX, tileY, usgsHere, zoomFor, type ImagerySource } from './closeImagery';

// Sharp satellite / aerial pictures under the camera, only when zoomed close (see closeImagery.ts).
// Paul's earth picture stays everywhere else; nothing is requested at the far view.
// Two 4x4 patches of 256 px tiles: a sharp one in the middle, and a coarser one that reaches the screen edges.
const N = 4, TILE = 256, KM = 2124;
const camLocal = new THREE.Vector3();

type Built = { key: string; mesh: THREE.Mesh; sources: ImagerySource[]; born: number };
const FADE_MS = 350; // a new picture fades in over the old one, which goes when it is covered (no pop between levels)
type Failed = { key: string; at: number; again: boolean };

function loadTile(url: string) {
  return new Promise<HTMLImageElement | null>(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = setTimeout(() => resolve(null), 8000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

// Outside its coverage USGS answers with a one-colour tile; never paint that over the satellite picture.
const probe = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function blank(img: HTMLImageElement) {
  if (!probe) return false;
  probe.canvas.width = probe.canvas.height = 4;
  probe.drawImage(img, 0, 0, 4, 4);
  const d = probe.getImageData(0, 0, 4, 4).data;
  for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 6) return false;
  return true;
}

type Painted = { canvas: HTMLCanvasElement; drew: ImagerySource[] };
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

// Paints one block (x0..x0+3, y0..y0+3 at zoom z); a source without that zoom is drawn from its own deepest level, enlarged.
// Satellite first, US photos over it, so either one failing leaves the other's picture. US photos only from zoom 14
// (coarser, their coast edges smear over the sea), unless the satellite picture failed. If the photos are slow,
// early() shows the satellite picture meanwhile.
async function paint(z: number, x0: number, y0: number, sources: ImagerySource[], early: (p: Painted) => void): Promise<Painted | null> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N * TILE;
  const ctx = canvas.getContext('2d')!;
  const drew: ImagerySource[] = [];
  const layer = async (name: ImagerySource) => {
    const src = SOURCES[name], zs = Math.min(z, src.maxZoom), s = 2 ** (z - zs), max = 2 ** zs, jobs = [];
    let n = 0;
    for (let ty = Math.floor(y0 / s); ty <= Math.floor((y0 + N - 1) / s); ty++) {
      if (ty < 0 || ty >= max) continue;
      for (let tx = Math.floor(x0 / s); tx <= Math.floor((x0 + N - 1) / s); tx++) {
        jobs.push(loadTile(src.url(zs, ((tx % max) + max) % max, ty)).then(img => {
          if (!img || (name === 'usgs' && blank(img))) return;
          ctx.drawImage(img, (tx * s - x0) * TILE, (ty * s - y0) * TILE, TILE * s, TILE * s);
          n++;
        }));
      }
    }
    await Promise.all(jobs);
    if (n) { drew.push(name); imageryDown.delete(name); } else if (jobs.length) imageryDown.add(name);
  };
  if (sources.includes('eox-2016')) await layer('eox-2016');
  if (sources.includes('usgs') && (z >= 14 || !drew.length)) {
    const us = layer('usgs');
    if (drew.length && (await Promise.race([us.then(() => false), wait(1500).then(() => true)]))) early({ canvas, drew: [...drew] });
    await us;
  }
  return drew.length ? { canvas, drew } : null;
}

function patchGeometry(z: number, x0: number, y0: number) {
  const seg = 16, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
    const v = latLngToVector3(tileLat(y0 + (N * j) / seg, z), tileLng(x0 + (N * i) / seg, z), EARTH_RADIUS);
    pos.push(v.x, v.y, v.z);
    uv.push(i / seg, 1 - j / seg);
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(index);
}

export function CloseImagery() {
  const group = useRef<THREE.Group>(null);
  const { camera, controls, size } = useThree();
  const material = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }), []);
  // [0] the coarse patch (drawn first), [1] the sharp one
  const patches = useRef<(Built | null)[]>([null, null]);
  const pending = useRef<string[]>(['', '']), lastBuild = useRef([0, 0]);
  const failed = useRef<Failed[]>([{ key: '', at: 0, again: false }, { key: '', at: 0, again: false }]);
  const alive = useRef(true);
  const leaving = useRef<{ mesh: THREE.Mesh; until: number }[]>([]);

  useEffect(() => () => {
    alive.current = false;
    for (const m of [...patches.current.map(p => p?.mesh), ...leaving.current.map(l => l.mesh)]) if (m) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    material.dispose();
    setImageryCredit(null);
  }, [material]);

  // Runs before the orbit controls (priority -1), so their zoom limit is right in the same frame.
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const cam = camera as THREE.PerspectiveCamera;
    // The close-up camera looks at a point on the land (maybe leaning): the pictures follow that point and its distance.
    const held = view.mode !== 'orbit';
    const alt = held ? view.dist : cam.position.length() - EARTH_RADIUS;
    g.parent?.worldToLocal(camLocal.copy(cam.position));
    const lat = held ? view.lat : THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(camLocal.y / camLocal.length(), -1, 1)));
    const lng = held ? view.lng : THREE.MathUtils.radToDeg(Math.atan2(-camLocal.z, camLocal.x));

    // The zoom limit belongs to the close-up camera (GroundControls) now: it no longer waits for pictures to load,
    // which made the camera stop and jump. The near plane still follows the camera's height above the ground.
    const c = controls as unknown as { zoomSpeed?: number } | null;
    const have = CLOSE_IMAGERY.filter(s => patches.current.some(p => p?.sources.includes(s)));
    // The controls zoom by distance from the Earth's centre (0.95^zoomSpeed a wheel notch); close up, make each notch take
    // about 10% of the height instead, so 53 km, 8 km and 2 km are all reachable. 0.6 is Globe3D's zoomSpeed, kept above the close-up height.
    if (c) c.zoomSpeed = alt < CLOSE_ALT ? (0.6 * Math.log((EARTH_RADIUS + 0.9 * alt) / (EARTH_RADIUS + alt))) / Math.log(0.95 ** 0.6) : 0.6;
    const near = Math.max(1e-6, Math.min(0.005, (cam.position.length() - EARTH_RADIUS) * 0.3));
    if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); }

    material.opacity = THREE.MathUtils.clamp((CLOSE_ALT - alt) / (CLOSE_ALT * 0.3), 0, 1);
    g.visible = material.opacity > 0.01;
    if (!g.visible) { setImageryCredit(null); return; }

    const usgs = usgsHere(lat, lng);
    const sources = CLOSE_IMAGERY.filter(s => s !== 'usgs' || usgs);
    const top = Math.max(...sources.map(s => SOURCES[s].maxZoom));
    const zSharp = zoomFor(lat, alt * KM, size.height, cam.fov, top);
    // Credit only what is on screen: nothing loaded (a service down) means no close-up credit.
    setImageryCredit(have.length ? have.map(s => SOURCES[s].credit).join(' · ') : null);

    const now = performance.now();
    // The coarse patch is one level coarser when a 2048 px block reaches the screen edges, else two.
    const coarse = Math.max(size.width, size.height) <= 1536 ? 1 : 2;
    [zSharp - coarse, zSharp].forEach((z, k) => {
      const x0 = Math.round(tileX(lng, z)) - N / 2, y0 = Math.round(tileY(lat, z)) - N / 2;
      const key = `${z}/${x0}/${y0}/${sources.join('+')}`;
      // Repaint only when the middle reaches another tile, at most once a second per patch.
      // A block where nothing loaded (services down) gets one quiet retry after 20 s, then waits until the view moves on.
      const f = failed.current[k];
      if (key === patches.current[k]?.key || key === pending.current[k] || now - lastBuild.current[k] < 1000) return;
      if (key === f.key && (f.again || now - f.at < 20000)) return;
      if (key === f.key) f.again = true;
      pending.current[k] = key;
      lastBuild.current[k] = now;
      const show = ({ canvas, drew }: Painted) => {
        if (!alive.current || pending.current[k] !== key) return;
        const cur = patches.current[k];
        if (cur?.key === key) { (cur.mesh.material as THREE.MeshBasicMaterial).map!.needsUpdate = true; cur.sources = drew; return; }
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        // No mipmaps: seen from straight above at about one tile pixel per screen pixel they add nothing, and building them stalls a drag.
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        const mat = material.clone();
        mat.map = texture;
        const mesh = new THREE.Mesh(patchGeometry(z, x0, y0), mat);
        mesh.renderOrder = k - 3;
        mesh.raycast = () => null;
        if (cur) { cur.mesh.renderOrder = k - 3.5; leaving.current.push({ mesh: cur.mesh, until: performance.now() + FADE_MS }); }
        g.add(mesh);
        patches.current[k] = { key, mesh, sources: drew, born: performance.now() };
      };
      paint(z, x0, y0, sources, show).then(done => {
        if (done) show(done);
        else if (pending.current[k] === key && key !== f.key) failed.current[k] = { key, at: now, again: false };
        if (pending.current[k] === key) pending.current[k] = '';
      });
    });
    for (const p of patches.current) if (p) (p.mesh.material as THREE.MeshBasicMaterial).opacity = material.opacity * Math.min(1, (now - p.born) / FADE_MS);
    leaving.current = leaving.current.filter(({ mesh, until }) => {
      if (now < until) { (mesh.material as THREE.MeshBasicMaterial).opacity = material.opacity; return true; }
      g.remove(mesh); mesh.geometry.dispose(); (mesh.material as THREE.MeshBasicMaterial).map?.dispose(); (mesh.material as THREE.Material).dispose();
      return false;
    });
  }, -2);

  return <group ref={group} />;
}

// The close-up credit as one short line ("Imagery: EOX 2016 · USGS"); a tap opens the full credit text.
export function ImageryCreditPill({ className = '' }: { className?: string }) {
  const credit = useImageryCredit();
  if (!credit) return null;
  const short = CLOSE_IMAGERY.filter(s => credit.includes(SOURCES[s].credit)).map(s => SOURCES[s].short).join(' · ');
  return (
    <details className={`pointer-events-auto w-fit max-w-full text-[10px] leading-snug text-white/80 ${className}`}>
      <summary className="w-fit cursor-pointer list-none rounded-full bg-black/45 px-2 py-0.5 [&::-webkit-details-marker]:hidden">Imagery: {short} <span aria-hidden="true">ⓘ</span></summary>
      <p className="mt-1 rounded-md bg-black/60 px-2 py-1">Close-up imagery: {credit}</p>
    </details>
  );
}
