import * as THREE from 'three';

export const EARTH_RADIUS = 3;
// Sun direction in world space: the Earth turns under it, so the terminator stays put on screen.
export const SUN_DIRECTION = new THREE.Vector3(-0.86, 0.32, 0.4).normalize();

// Matches three.js SphereGeometry's UV layout (u=0.5 is longitude 0, the image top is north).
export function latLngToVector3(lat: number, lng: number, radius = EARTH_RADIUS): THREE.Vector3 {
  const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lng);
  return new THREE.Vector3(radius * Math.cos(la) * Math.cos(lo), radius * Math.sin(la), -radius * Math.cos(la) * Math.sin(lo));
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
    points.push(p.normalize().multiplyScalar(EARTH_RADIUS * (1.0015 + lift * Math.sin(Math.PI * t))));
  }
  return points;
}
