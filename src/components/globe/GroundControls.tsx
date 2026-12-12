import { useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EARTH_RADIUS } from './geo';
import { closestAt } from './closeImagery';
import { groundRadius } from './terrain';
import { outlineAt } from './CommunityOutlines';
import { HANDOFF, KM, flightPlan, flying, ground, groundPose, setClose, toLatLng, view, type Spot } from './groundView';

// The close-up camera (see groundView.ts). Lives inside the globe's turning group, so a place stays put under it.
// Above HANDOFF Paul's OrbitControls drive the globe exactly as before; below it this takes over:
// the wheel and a pinch zoom toward the pointer, a drag holds the land under the hand, right-drag (or two
// fingers) turns and leans the view. A flight (one click on a place) runs here at any height.
type Orbit = { enabled: boolean; minDistance: number; update(): void };
const MAX_TILT = THREE.MathUtils.degToRad(70);
const CLEAR = 0.15 / KM; // the camera stays at least 150 m over the ground
const pose = { pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3() };
const ray = new THREE.Raycaster(), sphere = new THREE.Sphere(new THREE.Vector3(), EARTH_RADIUS), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
const spot = (): Spot => ({ lat: view.lat, lng: view.lng, dist: view.dist, heading: view.heading, tilt: view.tilt });
const minDist = () => closestAt(view.lat, view.lng);

export function GroundControls({ turn, still, onPlace }: { turn?: MutableRefObject<{ rest: number }>; still: boolean; onPlace?(id: string): void }) {
  const me = useRef<THREE.Group>(null);
  const { camera, gl, controls } = useThree();
  const want = useRef(view.dist), anchor = useRef<THREE.Vector3 | null>(null), vel = useRef({ lat: 0, lng: 0 });
  const flight = useRef<{ plan: ReturnType<typeof flightPlan>; t: number; to: Spot; then?: () => void } | null>(null);
  const frame = useRef(0);

  const group = () => me.current?.parent ?? null;
  const orbit = () => controls as unknown as Orbit | null;

  // Put the camera where the view says.
  const apply = () => {
    const g = group();
    if (!g) return;
    g.updateWorldMatrix(true, false);
    // Aimed at the ground's real height, and never inside a hill (a lean low over steep land).
    groundPose(view, pose, groundRadius(view.lat, view.lng));
    const at = toLatLng(pose.pos), floor = groundRadius(at.lat, at.lng) + CLEAR;
    if (pose.pos.length() < floor) pose.pos.setLength(floor);
    camera.position.copy(pose.pos).applyMatrix4(g.matrixWorld);
    camera.up.copy(pose.up).transformDirection(g.matrixWorld);
    camera.lookAt(pose.target.applyMatrix4(g.matrixWorld));
    camera.updateMatrixWorld();
  };
  // The point of the land under a screen position, in the globe's own frame (unit length), or null over the sky.
  const landAt = (x: number, y: number) => {
    const r = gl.domElement.getBoundingClientRect(), g = group();
    if (!g) return null;
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectSphere(sphere, hit)) return null;
    return g.worldToLocal(hit.clone()).normalize();
  };
  const cameraSpot = (): Spot => {
    const g = group(), local = g ? g.worldToLocal(camera.position.clone()) : camera.position.clone();
    return { ...toLatLng(local), dist: camera.position.length() - EARTH_RADIUS, heading: 0, tilt: 0 };
  };
  const toOrbit = () => {
    view.mode = 'orbit';
    view.heading = view.tilt = 0;
    apply();
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    const c = orbit();
    if (c) { c.enabled = true; c.update(); }
  };
  const toGround = (s: Spot) => {
    Object.assign(view, s, { mode: 'ground' as const });
    want.current = s.dist;
    anchor.current = null;
    const c = orbit();
    if (c) c.enabled = false;
  };

  useEffect(() => {
    ground.fly = (to, then) => {
      const from = view.mode === 'orbit' ? cameraSpot() : spot();
      vel.current = { lat: 0, lng: 0 };
      const c = orbit();
      if (c) c.enabled = false;
      // Reduced motion: no long flight, the view simply moves there.
      if (still) { Object.assign(view, to); if (to.dist <= HANDOFF * 1.001) { toGround(to); apply(); } else toOrbit(); then?.(); return; }
      Object.assign(view, from, { mode: 'flight' as const });
      flight.current = { plan: flightPlan(from, to), t: 0, to, then };
      flying.to = to;
    };
    ground.back = () => {
      const rest = Math.max(HANDOFF * 2, (turn?.current.rest ?? EARTH_RADIUS * 3.5) - EARTH_RADIUS);
      ground.fly({ lat: view.lat, lng: view.lng, dist: rest, heading: 0, tilt: 0 });
    };
    ground.cancel = () => {
      if (view.mode !== 'flight') return;
      flight.current = null;
      flying.to = null;
      if (view.dist <= HANDOFF) toGround(spot()); else toOrbit();
    };
    return () => { ground.fly = () => {}; ground.back = () => {}; ground.cancel = () => {}; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, controls, still, turn]);

  // Input on the canvas, only while the close-up camera is in charge (any touch also stops a flight).
  useEffect(() => {
    const el = gl.domElement;
    const pts = new Map<number, { x: number; y: number }>();
    let button = 0, lastMove = 0;
    let tap: { x: number; y: number; t: number } | null = null; // a press that has not moved yet: a click on the land
    const turnLean = (dx: number, dy: number) => {
      view.heading -= dx * 0.006;
      view.tilt = THREE.MathUtils.clamp(view.tilt - dy * 0.005, 0, MAX_TILT); // drag up: lean toward the horizon, as in Google Earth
    };
    const down = (e: PointerEvent) => {
      if (view.mode === 'flight') ground.cancel();
      if (view.mode !== 'ground') return;
      el.setPointerCapture?.(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      button = e.button === 2 || e.ctrlKey || e.shiftKey ? 2 : 0;
      tap = pts.size === 1 && button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
      vel.current = { lat: 0, lng: 0 };
    };
    const move = (e: PointerEvent) => {
      const prev = pts.get(e.pointerId);
      if (view.mode !== 'ground' || !prev) return;
      const now = performance.now(), dt = Math.max(1, now - lastMove) / 1000;
      lastMove = now;
      if (pts.size === 1) {
        const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
        if (button === 2) turnLean(dx, dy);
        else if (view.tilt > 0.05) turnLean(dx, dy); // leaning over the land: a drag walks round it
        else {
          // Hold the land under the hand: the point under the pointer before the move goes to where the pointer is now.
          const a = landAt(prev.x, prev.y), b = landAt(e.clientX, e.clientY);
          if (a && b) {
            const before = { lat: view.lat, lng: view.lng };
            const f = toLatLng(spotVector().add(a).sub(b));
            view.lat = THREE.MathUtils.clamp(f.lat, -85, 85);
            view.lng = f.lng;
            vel.current = { lat: (view.lat - before.lat) / dt, lng: wrapDeg(view.lng - before.lng) / dt };
          }
        }
        apply();
      } else if (pts.size === 2) {
        const [o] = [...pts.entries()].filter(([id]) => id !== e.pointerId);
        const p0 = o[1];
        const span0 = Math.hypot(prev.x - p0.x, prev.y - p0.y), span1 = Math.hypot(e.clientX - p0.x, e.clientY - p0.y);
        if (span0 > 10 && span1 > 10) {
          want.current = THREE.MathUtils.clamp(want.current * (span0 / span1), minDist(), HANDOFF * 1.3);
          anchor.current = landAt((e.clientX + p0.x) / 2, (e.clientY + p0.y) / 2);
          const a0 = Math.atan2(prev.y - p0.y, prev.x - p0.x), a1 = Math.atan2(e.clientY - p0.y, e.clientX - p0.x);
          view.heading -= wrapRad(a1 - a0);
          view.tilt = THREE.MathUtils.clamp(view.tilt - ((e.clientY - prev.y) / 2) * 0.005, 0, MAX_TILT);
        }
      }
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6) tap = null;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      if (tap && !pts.size && view.mode === 'ground' && performance.now() - tap.t < 600) {
        // Inside a property's recorded lines: its card. The ray meets the relief, not the bare sphere (one refinement).
        const at = landAt(e.clientX, e.clientY);
        if (at) {
          let ll = toLatLng(at);
          sphere.radius = groundRadius(ll.lat, ll.lng);
          const on = landAt(e.clientX, e.clientY);
          sphere.radius = EARTH_RADIUS;
          if (on) ll = toLatLng(on);
          const id = outlineAt(ll.lat, ll.lng);
          if (id) onPlace?.(id);
        }
      }
      tap = null;
      if (performance.now() - lastMove > 80) vel.current = { lat: 0, lng: 0 }; // held still before letting go: no glide
    };
    const wheel = (e: WheelEvent) => {
      if (view.mode === 'flight') ground.cancel();
      if (view.mode !== 'ground') return;
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
      want.current = THREE.MathUtils.clamp(want.current * Math.exp(THREE.MathUtils.clamp(dy, -400, 400) * 0.0018), minDist(), HANDOFF * 1.3);
      anchor.current = landAt(e.clientX, e.clientY);
    };
    const menu = (e: Event) => { if (view.mode === 'ground') e.preventDefault(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('contextmenu', menu);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('contextmenu', menu);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera]);

  // Runs before the imagery (-2) and the orbit controls (-1), so both see this frame's camera.
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1), c = orbit();
    if (view.mode === 'orbit') {
      if (c) c.minDistance = EARTH_RADIUS + HANDOFF;
      const alt = camera.position.length() - EARTH_RADIUS;
      // Zoomed down to the handoff height: the same view, now held by the close-up camera.
      if (alt <= HANDOFF * 1.002) { toGround(cameraSpot()); apply(); }
    } else if (view.mode === 'flight' && flight.current) {
      const f = flight.current;
      f.t = Math.min(1, f.t + dt / f.plan.seconds);
      Object.assign(view, f.plan.at(f.t));
      apply();
      if (f.t >= 1) {
        flight.current = null;
        flying.to = null;
        Object.assign(view, f.to);
        if (f.to.dist <= HANDOFF * 1.001) { toGround(f.to); apply(); } else toOrbit();
        f.then?.();
      }
    } else if (view.mode === 'ground') {
      // Zoom eases toward the wanted height; the point under the pointer stays under it.
      want.current = Math.max(want.current, minDist()); // a picture service went down: rise gently to what still loads
      const d0 = view.dist, d1 = d0 + (want.current - d0) * (1 - Math.exp(-dt * 12));
      if (anchor.current && Math.abs(d1 - d0) > 1e-9) {
        const f = toLatLng(spotVector().lerp(anchor.current, 1 - d1 / d0).normalize());
        view.lat = THREE.MathUtils.clamp(f.lat, -85, 85);
        view.lng = f.lng;
      }
      view.dist = d1;
      if (Math.abs(want.current - d1) < want.current * 0.002) anchor.current = null;
      // A drag let go while moving glides on and slows down.
      const v = vel.current;
      if (v.lat || v.lng) {
        view.lat = THREE.MathUtils.clamp(view.lat + v.lat * dt, -85, 85);
        view.lng += v.lng * dt;
        const k = Math.exp(-dt * 5);
        v.lat *= k; v.lng *= k;
        if (Math.abs(v.lat) + Math.abs(v.lng) < 1e-7) vel.current = { lat: 0, lng: 0 };
      }
      // Rising back toward the globe, the view turns north-up and straightens, then the globe controls take over.
      if (view.dist > HANDOFF * 0.5) {
        const k = Math.exp(-dt * 6);
        view.heading = wrapRad(view.heading) * k;
        view.tilt *= k;
      }
      if (view.dist >= HANDOFF * 0.999 && want.current > HANDOFF && Math.abs(view.heading) < 0.01 && view.tilt < 0.01) {
        view.dist = HANDOFF * 1.01;
        toOrbit();
      } else apply();
    }
    const near = view.mode === 'ground' || (view.mode === 'flight' && (flight.current?.to.dist ?? 1) <= HANDOFF);
    setClose(near);
    if (frame.current++ % 10 === 0) gl.domElement.dataset.altKm = ((camera.position.length() - EARTH_RADIUS) * KM).toFixed(2);
  }, -3);

  return <group ref={me} />;
}

const spotVector = () => {
  const la = THREE.MathUtils.degToRad(view.lat), lo = THREE.MathUtils.degToRad(view.lng);
  return new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo));
};
const wrapRad = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const wrapDeg = (a: number) => ((a + 540) % 360) - 180;
