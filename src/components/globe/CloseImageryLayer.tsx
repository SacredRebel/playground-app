import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EARTH_RADIUS, latLngToVector3 } from './geo';
import { CLOSE_ALT, CLOSE_IMAGERY, FAR_MIN_ALT, SOURCES, minAltAt, setImageryCredit, tileLat, tileLng, tileX, tileY, usgsHere, zoomFor, type ImagerySource } from './closeImagery';

// Sharp satellite / aerial pictures under the camera, only when zoomed close (see closeImagery.ts).
// Paul's earth picture stays everywhere else; nothing is requested at the far view.
// Two 4x4 patches of 256 px tiles: a sharp one in the middle, and a coarser one that reaches the screen edges.
const N = 4, TILE = 256, KM = 2124;
const camLocal = new THREE.Vector3();

type Built = { key: string; mesh: THREE.Mesh; sources: ImagerySource[] };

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

// Paints one block (x0..x0+3, y0..y0+3 at zoom z); a source without that zoom is drawn from its own deepest level, enlarged.
async function paint(z: number, x0: number, y0: number, sources: ImagerySource[]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N * TILE;
  const ctx = canvas.getContext('2d')!;
  let drawn = 0;
  for (const name of sources) {
    const src = SOURCES[name], zs = Math.min(z, src.maxZoom), s = 2 ** (z - zs), max = 2 ** zs, jobs = [];
    for (let ty = Math.floor(y0 / s); ty <= Math.floor((y0 + N - 1) / s); ty++) {
      if (ty < 0 || ty >= max) continue;
      for (let tx = Math.floor(x0 / s); tx <= Math.floor((x0 + N - 1) / s); tx++) {
        jobs.push(loadTile(src.url(zs, ((tx % max) + max) % max, ty)).then(img => {
          if (!img || (name === 'usgs' && blank(img))) return;
          ctx.drawImage(img, (tx * s - x0) * TILE, (ty * s - y0) * TILE, TILE * s, TILE * s);
          drawn++;
        }));
      }
    }
    await Promise.all(jobs); // satellite first, aerial photos painted over it
  }
  return drawn ? canvas : null;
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
  const pending = useRef<string[]>(['', '']), failed = useRef<string[]>(['', '']), lastBuild = useRef([0, 0]);
  const minDistance = useRef(EARTH_RADIUS + 0.025);
  const alive = useRef(true);

  useEffect(() => () => {
    alive.current = false;
    for (const p of patches.current) if (p) { p.mesh.geometry.dispose(); (p.mesh.material as THREE.Material).dispose(); }
    material.dispose();
    setImageryCredit(null);
  }, [material]);

  // Runs before the orbit controls (priority -1), so their zoom limit is right in the same frame.
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const cam = camera as THREE.PerspectiveCamera;
    const alt = cam.position.length() - EARTH_RADIUS;
    g.parent?.worldToLocal(camLocal.copy(cam.position));
    const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(camLocal.y / camLocal.length(), -1, 1)));
    const lng = THREE.MathUtils.radToDeg(Math.atan2(-camLocal.z, camLocal.x));

    // Zoom limit by what is under the camera (eased, so leaving the US lifts the camera gently); near plane follows the height.
    const c = controls as unknown as { minDistance?: number; zoomSpeed?: number } | null;
    // Until a sharp picture has loaded (or if the services are down) the original 53 km limit stays.
    const floor = patches.current.some(Boolean) ? minAltAt(lat, lng) : FAR_MIN_ALT;
    minDistance.current += (EARTH_RADIUS + floor - minDistance.current) * 0.08;
    if (c) c.minDistance = minDistance.current;
    // The controls zoom by distance from the Earth's centre (0.95^zoomSpeed a wheel notch); close up, make each notch take
    // about 10% of the height instead, so 53 km, 8 km and 2 km are all reachable. 0.6 is Globe3D's zoomSpeed, kept above the close-up height.
    if (c) c.zoomSpeed = alt < CLOSE_ALT ? (0.6 * Math.log((EARTH_RADIUS + 0.9 * alt) / (EARTH_RADIUS + alt))) / Math.log(0.95 ** 0.6) : 0.6;
    const near = Math.min(0.005, alt * 0.3);
    if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); }

    material.opacity = THREE.MathUtils.clamp((CLOSE_ALT - alt) / (CLOSE_ALT * 0.3), 0, 1);
    g.visible = material.opacity > 0.01;
    if (!g.visible) { setImageryCredit(null); return; }

    const usgs = usgsHere(lat, lng);
    const sources = CLOSE_IMAGERY.filter(s => s !== 'usgs' || usgs);
    const top = Math.max(...sources.map(s => SOURCES[s].maxZoom));
    const zSharp = zoomFor(lat, alt * KM, size.height, cam.fov, top);
    // Credit only what is on screen: nothing loaded (a service down) means no close-up credit.
    const used = CLOSE_IMAGERY.filter(s => patches.current.some(p => p?.sources.includes(s)));
    setImageryCredit(used.length ? used.map(s => SOURCES[s].credit).join(' · ') : null);

    const now = performance.now();
    // The coarse patch is one level coarser when a 2048 px block reaches the screen edges, else two.
    const coarse = Math.max(size.width, size.height) <= 1536 ? 1 : 2;
    [zSharp - coarse, zSharp].forEach((z, k) => {
      const x0 = Math.round(tileX(lng, z)) - N / 2, y0 = Math.round(tileY(lat, z)) - N / 2;
      // US photos only from zoom 14 (about 10 km up): coarser, their coast edges smear over the sea.
      const use = sources.filter(s => s !== 'usgs' || z >= 14);
      const key = `${z}/${x0}/${y0}/${use.join('+')}`;
      // Repaint only when the middle reaches another tile, at most once a second per patch.
      // A block that failed (service down) is not asked again until the view moves to another one.
      if (key === patches.current[k]?.key || key === pending.current[k] || key === failed.current[k] || now - lastBuild.current[k] < 1000) return;
      pending.current[k] = key;
      lastBuild.current[k] = now;
      paint(z, x0, y0, use).then(canvas => {
        if (!alive.current || pending.current[k] !== key) return;
        pending.current[k] = '';
        if (!canvas) { failed.current[k] = key; return; }
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        const mat = material.clone();
        mat.map = texture;
        const mesh = new THREE.Mesh(patchGeometry(z, x0, y0), mat);
        mesh.renderOrder = k - 3;
        mesh.raycast = () => null;
        const old = patches.current[k];
        if (old) { g.remove(old.mesh); old.mesh.geometry.dispose(); (old.mesh.material as THREE.MeshBasicMaterial).map?.dispose(); (old.mesh.material as THREE.Material).dispose(); }
        g.add(mesh);
        patches.current[k] = { key, mesh, sources: use };
      });
    });
    for (const p of patches.current) if (p) (p.mesh.material as THREE.MeshBasicMaterial).opacity = material.opacity;
  }, -2);

  return <group ref={group} />;
}
