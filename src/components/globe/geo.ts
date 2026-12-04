import * as THREE from 'three';

export const EARTH_RADIUS = 3;
// Sun direction in world space: the Earth turns under it, so the terminator stays put on screen.
export const SUN_DIRECTION = new THREE.Vector3(-0.86, 0.32, 0.4).normalize();

// Matches three.js SphereGeometry's UV layout (u=0.5 is longitude 0, the image top is north).
export function latLngToVector3(lat: number, lng: number, radius = EARTH_RADIUS): THREE.Vector3 {
  const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lng);
  return new THREE.Vector3(radius * Math.cos(la) * Math.cos(lo), radius * Math.sin(la), -radius * Math.cos(la) * Math.sin(lo));
}

// Online communities float on a ring of satellites at this radius (no physical place).
export const ORBIT_RADIUS = EARTH_RADIUS * 1.32;
export const nodeVector = (n: { lat: number; lng: number; online?: boolean }, surface = EARTH_RADIUS) => latLngToVector3(n.lat, n.lng, n.online ? ORBIT_RADIUS : surface);

// True when the Earth hides `p` from the camera (the segment camera→p passes through the sphere).
export function hiddenByEarth(camera: THREE.Vector3, p: THREE.Vector3, radius = EARTH_RADIUS) {
  const d = p.clone().sub(camera), t = -camera.dot(d) / d.lengthSq();
  return t > 0 && t < 1 && camera.clone().addScaledVector(d, t).length() < radius;
}

// Great-circle arc lifted off the surface; the lift grows with the distance between the ends.
export function arcPoints(a: THREE.Vector3, b: THREE.Vector3, segments = 64): THREE.Vector3[] {
  const ua = a.clone().normalize(), ub = b.clone().normalize();
  // Short local links stay low (a 15 km link must not tower 100 km over the land).
  const angle = ua.angleTo(ub), lift = Math.min(0.02, angle * 0.3) + 0.32 * (angle / Math.PI);
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = angle < 1e-6 ? ua.clone() : ua.clone().multiplyScalar(Math.sin((1 - t) * angle)).add(ub.clone().multiplyScalar(Math.sin(t * angle))).divideScalar(Math.sin(angle));
    // An end on the satellite ring rises to it; surface ends stay on the ground.
    const base = THREE.MathUtils.lerp(Math.max(a.length(), EARTH_RADIUS * 1.0015), Math.max(b.length(), EARTH_RADIUS * 1.0015), t);
    points.push(p.normalize().multiplyScalar(base + EARTH_RADIUS * lift * Math.sin(Math.PI * t)));
  }
  return points;
}
