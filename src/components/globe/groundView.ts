import { useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { EARTH_RADIUS, latLngToVector3 } from './geo';

// The close-up camera ("ground view"): a point on the land it looks at, how far it stands off, which way it faces
// and how far it leans over. Paul's globe (OrbitControls, looking at the Earth's centre) stays as it was above
// HANDOFF; below it this camera takes over, straight down at first, so the switch cannot be seen.
export const KM = 2124; // km per globe unit
export const HANDOFF = 150 / KM;
export type Mode = 'orbit' | 'ground' | 'flight';
export type Spot = { lat: number; lng: number; dist: number; heading: number; tilt: number };

export const view = { mode: 'orbit' as Mode, lat: 0, lng: 0, dist: 1, heading: 0, tilt: 0 };
// Where a flight is going: the close-up pictures load for there from the start, not for every place passed on the way.
export const flying: { to: Spot | null } = { to: null };

// Start a flight from anywhere: ClusterLayer and the Back button call these; GroundControls fills them in.
// `then` runs when the flight lands (not when someone interrupts it).
export const ground: { fly(to: Spot, then?: () => void): void; back(): void; cancel(): void } = { fly() {}, back() {}, cancel() {} };

// "Close" for the page (the Back button): the camera is under the handoff height or flying down to it.
let close = false;
const listeners = new Set<() => void>();
export function setClose(next: boolean) {
  if (next === close) return;
  close = next;
  listeners.forEach(l => l());
}
export const useGroundClose = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l); }, () => close);

const Y = new THREE.Vector3(0, 1, 0);
const n = new THREE.Vector3(), east = new THREE.Vector3(), north = new THREE.Vector3(), h = new THREE.Vector3();

// Camera position, the point it looks at and its up direction, in the globe's own (turning) frame.
export function groundPose(s: Spot, out: { pos: THREE.Vector3; target: THREE.Vector3; up: THREE.Vector3 }, surface = EARTH_RADIUS) {
  out.target.copy(latLngToVector3(s.lat, s.lng, surface));
  n.copy(out.target).normalize();
  east.crossVectors(Y, n).normalize();
  north.crossVectors(n, east);
  h.copy(north).multiplyScalar(Math.cos(s.heading)).addScaledVector(east, Math.sin(s.heading));
  out.pos.copy(out.target).addScaledVector(n, s.dist * Math.cos(s.tilt)).addScaledVector(h, -s.dist * Math.sin(s.tilt));
  out.up.copy(h).multiplyScalar(Math.cos(s.tilt)).addScaledVector(n, Math.sin(s.tilt));
  return out;
}

export function toLatLng(v: THREE.Vector3) {
  const r = v.length();
  return { lat: THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(v.y / r, -1, 1))), lng: THREE.MathUtils.radToDeg(Math.atan2(-v.z, v.x)) };
}

const angleBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  latLngToVector3(a.lat, a.lng, 1).angleTo(latLngToVector3(b.lat, b.lng, 1));
const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// One continuous flight, after van Wijk & Nuij's "smooth and efficient zooming": the height moves evenly in
// log space and rises over long hops so both ends stay in sight; the travel along the ground is done by 75%,
// the last quarter only settles down onto the place.
export function flightPlan(a: Spot, b: Spot) {
  const span = angleBetween(a, b) * EARTH_RADIUS, la = Math.log(a.dist), lb = Math.log(b.dist);
  const peak = Math.log(Math.max(a.dist, b.dist, span * 0.9)), bump = Math.max(0, peak - Math.max(la, lb));
  const seconds = THREE.MathUtils.clamp(1.4 + 0.28 * Math.abs(peak - Math.min(la, lb)) / Math.LN2, 1.6, 5.5);
  const va = latLngToVector3(a.lat, a.lng, 1), vb = latLngToVector3(b.lat, b.lng, 1), dh = wrap(b.heading - a.heading);
  const at = (t: number): Spot => {
    const s = smooth(Math.min(1, t / 0.75)), k = smooth(t);
    const p = toLatLng(va.clone().lerp(vb, s).normalize());
    // Leaning over (the drone view) happens in the last part of the flight; straightening up, in the first part.
    const kt = b.tilt > a.tilt ? smooth(Math.max(0, (t - 0.55) / 0.45)) : smooth(Math.min(1, t / 0.45));
    return { ...p, dist: Math.exp(la + (lb - la) * k + bump * Math.sin(Math.PI * t)), heading: a.heading + dh * k, tilt: a.tilt + (b.tilt - a.tilt) * kt };
  };
  return { seconds, at };
}

// How far to stand off (looking straight down) so a place `radiusKm` from its middle fills `fill` of a free space
// `spanPx` across, on a view `viewHPx` high.
export function frameDist(radiusKm: number, vfovDeg: number, viewHPx: number, spanPx: number, fill = 0.8) {
  return (radiusKm / KM) * viewHPx / (fill * spanPx * Math.tan(THREE.MathUtils.degToRad(vfovDeg) / 2));
}

// Where to look (straight down, north up) so `place` shows `dx`, `dy` px right of / below the middle of the view:
// the middle of the space a docked card leaves free.
export function lookFor(place: { lat: number; lng: number }, dx: number, dy: number, dist: number, vfovDeg: number, viewHPx: number) {
  const perPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(vfovDeg) / 2)) / viewHPx / EARTH_RADIUS; // radians of ground per px
  return {
    lat: THREE.MathUtils.clamp(place.lat + THREE.MathUtils.radToDeg(dy * perPx), -85, 85),
    lng: place.lng - THREE.MathUtils.radToDeg((dx * perPx) / Math.cos(THREE.MathUtils.degToRad(place.lat))),
  };
}

// Middle and size of a set of points (lat, lng): a property's lines or a cluster's places.
export function extent(points: [number, number][]) {
  const v = new THREE.Vector3();
  for (const [la, lo] of points) v.add(latLngToVector3(la, lo, 1));
  const mid = toLatLng(v.lengthSq() ? v : latLngToVector3(points[0][0], points[0][1], 1));
  const radiusKm = Math.max(0, ...points.map(([la, lo]) => angleBetween(mid, { lat: la, lng: lo }) * 6371));
  return { ...mid, radiusKm };
}
