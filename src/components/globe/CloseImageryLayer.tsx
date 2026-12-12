import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EARTH_RADIUS, latLngToVector3 } from './geo';
import { flying, toLatLng, view } from './groundView';
import { TERRAIN_CREDIT, depthPull, droneNear, groundRadius, loadTerrain, terrainReady, terrainVersion } from './terrain';
import { CLOSE_ALT, CLOSE_IMAGERY, SOURCES, blocksFor, imageryDown, loadTile, tilesOf, useImageryCredit, setImageryCredit, tileLat, tileLng, type ImagerySource } from './closeImagery';

// Sharp satellite / aerial pictures under the camera, only when zoomed close (see closeImagery.ts).
// Paul's earth picture stays everywhere else; nothing is requested at the far view.
// Three patches of 256 px tiles, each fetched after the one before it so they never fight for the connection:
// a quick first look (2x2 coarse tiles, one round of requests), a 4x4 block that reaches the screen edges, a sharp 4x4 one in the middle.
const TILE = 256, KM = 2124;
const camLocal = new THREE.Vector3();

type Built = { key: string; mesh: THREE.Mesh; sources: ImagerySource[]; born: number; canvas: HTMLCanvasElement; partial: boolean; terrain: number; block: [number, number, number, number] };
const FADE_MS = 350; // a new picture fades in over the old one, which goes when it is covered (no pop between levels)
type Failed = { key: string; at: number; again: boolean };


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

type Painted = { canvas: HTMLCanvasElement; drew: ImagerySource[]; partial?: boolean };
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

// Paints one block (n x n tiles from x0, y0 at zoom z); a source without that zoom is drawn from its own deepest level, enlarged.
// Satellite first, US photos over it, so either one failing leaves the other's picture. US photos only from zoom 14
// (coarser, their coast edges smear over the sea), unless the satellite picture failed. If the photos are slow,
// early() shows the satellite picture meanwhile.
async function paint(z: number, x0: number, y0: number, n: number, sources: ImagerySource[], early: (p: Painted) => void): Promise<Painted | null> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n * TILE;
  const ctx = canvas.getContext('2d')!;
  const drew: ImagerySource[] = [];
  // Once the satellite picture is on screen, each US photo that arrives is shown at once (at most twice a second).
  let onScreen = false, lastShow = 0;
  let missing = 0;
  const layer = async (name: ImagerySource) => {
    let got = 0;
    const jobs = tilesOf(name, z, x0, y0, n).map(({ url, tx, ty, s }) => loadTile(url).then(img => {
      if (!img || (name === 'usgs' && blank(img))) return;
      ctx.drawImage(img, (tx * s - x0) * TILE, (ty * s - y0) * TILE, TILE * s, TILE * s);
      got++;
      if (onScreen && name === 'usgs' && performance.now() - lastShow > 500) { lastShow = performance.now(); early({ canvas, drew: [...drew, name], partial: true }); }
    }));
    await Promise.all(jobs);
    if (got) { drew.push(name); imageryDown.delete(name); missing += jobs.length - got; } else if (jobs.length) imageryDown.add(name);
  };
  if (sources.includes('eox-2016')) await layer('eox-2016');
  if (sources.includes('usgs') && (z >= 14 || !drew.length)) {
    const us = layer('usgs');
    if (drew.length && (await Promise.race([us.then(() => false), wait(1500).then(() => true)]))) { onScreen = true; lastShow = performance.now(); early({ canvas, drew: [...drew], partial: true }); }
    await us;
  }
  return drew.length ? { canvas, drew, partial: missing > 0 } : null;
}

// A patch lies on the ground's real height (terrain.ts; flat where none is loaded). Sharper patches get more segments.
// The first look (level 0) slopes down to sea level at its rim, so where the pictures end there is no cliff.
// Built round its own middle (mesh.position), so it does not shimmer close up.
const SEGMENTS = [16, 32, 64];
function patchGeometry(z: number, x0: number, y0: number, n: number, level: number) {
  const seg = SEGMENTS[level], pos: number[] = [], uv: number[] = [], index: number[] = [];
  const mid = latLngToVector3(tileLat(y0 + n / 2, z), tileLng(x0 + n / 2, z), EARTH_RADIUS);
  for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
    const lat = tileLat(y0 + (n * j) / seg, z), lng = tileLng(x0 + (n * i) / seg, z);
    const rim = level === 0 ? Math.min(1, Math.min(i, j, seg - i, seg - j) / 2) : 1;
    // A coarse level's long triangles would ride over valleys and hide the sharp level near the ground (the depth nudge
    // is only a few metres up close): its corners take the lowest ground within one cell, so it stays under the real land.
    let r = groundRadius(lat, lng);
    if (level < 2) for (let dj = -1; dj <= 1; dj += 0.5) for (let di = -1; di <= 1; di += 0.5)
      r = Math.min(r, groundRadius(tileLat(y0 + (n * (j + dj)) / seg, z), tileLng(x0 + (n * (i + di)) / seg, z)));
    const v = latLngToVector3(lat, lng, EARTH_RADIUS + (r - EARTH_RADIUS) * rim).sub(mid);
    pos.push(v.x, v.y, v.z);
    uv.push(i / seg, 1 - j / seg);
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(index);
  return { geometry, mid };
}
// Depth only: a sharper level wins over the coarser ones under it, and every level over the plain globe (see depthPull).
const PULL = [0.002, 0.006, 0.012];

export function CloseImagery() {
  const group = useRef<THREE.Group>(null);
  const { camera, controls, size, gl } = useThree();
  const material = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false }), []);
  // [0] the first look, [1] the coarse patch, [2] the sharp one (drawn in that order)
  const patches = useRef<(Built | null)[]>([null, null, null]);
  const pending = useRef<string[]>(['', '', '']), lastBuild = useRef([0, 0, 0]);
  const failed = useRef<Failed[]>([0, 1, 2].map(() => ({ key: '', at: 0, again: false })));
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
    // In a flight down to a place, the pictures are fetched for where it lands from the first frame (fetching for every
    // place passed on the way queued the landing's tiles behind dozens of stale ones: the land stayed blue).
    const held = view.mode !== 'orbit', to = view.mode === 'flight' && flying.to && flying.to.dist < CLOSE_ALT ? flying.to : null;
    const here = held ? view.dist : cam.position.length() - EARTH_RADIUS;
    g.parent?.worldToLocal(camLocal.copy(cam.position));
    const alt = to ? to.dist : here;
    const lat = to ? to.lat : held ? view.lat : THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(camLocal.y / camLocal.length(), -1, 1)));
    const lng = to ? to.lng : held ? view.lng : THREE.MathUtils.radToDeg(Math.atan2(-camLocal.z, camLocal.x));

    // The zoom limit belongs to the close-up camera (GroundControls) now: it no longer waits for pictures to load,
    // which made the camera stop and jump. The near plane still follows the camera's height above the ground.
    const c = controls as unknown as { zoomSpeed?: number } | null;
    const have = CLOSE_IMAGERY.filter(s => patches.current.some(p => p?.sources.includes(s)));
    // The controls zoom by distance from the Earth's centre (0.95^zoomSpeed a wheel notch); close up, make each notch take
    // about 10% of the height instead, so 53 km, 8 km and 2 km are all reachable. 0.6 is Globe3D's zoomSpeed, kept above the close-up height.
    if (c) c.zoomSpeed = alt < CLOSE_ALT ? (0.6 * Math.log((EARTH_RADIUS + 0.9 * alt) / (EARTH_RADIUS + alt))) / Math.log(0.95 ** 0.6) : 0.6;
    const camLL = toLatLng(camLocal);
    const near = Math.max(1e-6, Math.min(0.005, (cam.position.length() - groundRadius(camLL.lat, camLL.lng)) * 0.3));
    if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); }

    material.opacity = THREE.MathUtils.clamp((CLOSE_ALT - here) / (CLOSE_ALT * 0.3), 0, 1);
    g.visible = material.opacity > 0.01;
    if (!g.visible) setImageryCredit(null);
    if (!g.visible && !to) { gl.domElement.dataset.imagery = 'off'; return; }

    const { sources, blocks } = blocksFor(lat, lng, alt * KM, size.width, size.height, cam.fov);
    // Near a community's lines: its relief (only that community's tiles are asked for).
    const drone = alt < CLOSE_ALT ? droneNear(lat, lng) : null;
    if (drone) loadTerrain(drone.id, drone.lat, drone.lng);
    // Credit only what is on screen: nothing loaded (a service down) means no close-up credit.
    if (g.visible) setImageryCredit(have.length ? [...have.map(s => SOURCES[s].credit), ...(terrainReady() ? [TERRAIN_CREDIT.credit] : [])].join(' · ') : null);

    const now = performance.now();
    const keys: string[] = [];
    blocks.forEach(({ z, n, x0, y0 }, k) => {
      const key = `${z}/${x0}/${y0}/${n}/${sources.join('+')}`;
      keys[k] = key;
      // Wait for the level before (shown, failed, or 2.5 s), so the quick first look gets the connection to itself.
      // A level before that has not even started counts as waiting (before, it let the sharp block start first and take the connection).
      if (k > 0 && patches.current[k - 1]?.key !== keys[k - 1] && failed.current[k - 1].key !== keys[k - 1] && (pending.current[k - 1] !== keys[k - 1] || now - lastBuild.current[k - 1] < 2500)) return;
      // Repaint only when the middle reaches another tile, at most once a second per patch.
      // A block where nothing loaded (services down) gets one quiet retry after 20 s, then waits until the view moves on.
      const f = failed.current[k];
      // A patch with holes (tiles that timed out) is painted again after 4 s: what arrived comes from the cache, the rest is asked again.
      const cur0 = patches.current[k], holes = cur0?.key === key && cur0.partial && now - cur0.born > 4000;
      if ((key === cur0?.key && !holes) || key === pending.current[k] || now - lastBuild.current[k] < 1000) return;
      if (key === f.key && (f.again || now - f.at < 20000)) return;
      if (key === f.key) f.again = true;
      pending.current[k] = key;
      lastBuild.current[k] = now;
      const show = ({ canvas, drew, partial = false }: Painted) => {
        if (!alive.current || pending.current[k] !== key) return;
        const cur = patches.current[k];
        if (cur?.key === key && cur.canvas === canvas) { (cur.mesh.material as THREE.MeshBasicMaterial).map!.needsUpdate = true; cur.sources = drew; cur.partial = partial; return; }
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        // No mipmaps: seen from straight above at about one tile pixel per screen pixel they add nothing, and building them stalls a drag.
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        const mat = depthPull(material.clone(), PULL[k]);
        mat.map = texture;
        const { geometry, mid } = patchGeometry(z, x0, y0, n, k);
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.position.copy(mid);
        mesh.renderOrder = k - 4;
        mesh.raycast = () => null;
        if (cur) { cur.mesh.renderOrder = k - 4.5; leaving.current.push({ mesh: cur.mesh, until: performance.now() + FADE_MS }); }
        g.add(mesh);
        patches.current[k] = { key, mesh, sources: drew, born: performance.now(), canvas, partial, terrain: terrainVersion(), block: [z, x0, y0, n] };
      };
      paint(z, x0, y0, n, sources, show).then(done => {
        if (done) show(done);
        else if (pending.current[k] === key && key !== f.key) failed.current[k] = { key, at: now, again: false };
        if (pending.current[k] === key) pending.current[k] = '';
      });
    });
    // The relief arrived (or changed): the patches on screen take it, pictures unchanged.
    patches.current.forEach((p, k) => {
      if (!p || p.terrain === terrainVersion()) return;
      p.mesh.geometry.dispose();
      p.mesh.geometry = patchGeometry(...p.block, k).geometry;
      p.terrain = terrainVersion();
    });
    for (const p of patches.current) if (p) (p.mesh.material as THREE.MeshBasicMaterial).opacity = material.opacity * Math.min(1, (now - p.born) / FADE_MS);
    // For tests and captures: has the sharp picture for this view arrived? (sharp · coarse · loading)
    gl.domElement.dataset.terrain = drone && terrainReady() ? 'on' : 'off';
    gl.domElement.dataset.imagery = patches.current[2]?.key === keys[2] && !patches.current[2].partial ? 'sharp' : patches.current[0] || patches.current[1] ? 'coarse' : 'loading';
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
  const short = [...CLOSE_IMAGERY.filter(s => credit.includes(SOURCES[s].credit)).map(s => SOURCES[s].short), ...(credit.includes(TERRAIN_CREDIT.credit) ? [TERRAIN_CREDIT.short] : [])].join(' · ');
  return (
    <details className={`pointer-events-auto w-fit max-w-full text-[10px] leading-snug text-white/80 ${className}`}>
      <summary className="w-fit cursor-pointer list-none rounded-full bg-black/45 px-2 py-0.5 [&::-webkit-details-marker]:hidden">Imagery: {short} <span aria-hidden="true">ⓘ</span></summary>
      <p className="mt-1 rounded-md bg-black/60 px-2 py-1">Close-up imagery: {credit}</p>
    </details>
  );
}
