import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { HANDOFF, KM, extent, flightPlan, frameDist, groundPose } from '../src/components/globe/groundView';
import { EARTH_RADIUS, latLngToVector3 } from '../src/components/globe/geo';

const BMR = { lat: 34.47, lng: -119.2 };

describe('one-click flight to a place', () => {
  it('starts where it is, ends exactly on the place, and never dips under the end height on the way', () => {
    const from = { lat: 10, lng: -40, dist: 7.5, heading: 0, tilt: 0 }, to = { ...BMR, dist: 8 / KM, heading: 0, tilt: 0 };
    const plan = flightPlan(from, to);
    expect(plan.at(0).dist).toBeCloseTo(from.dist, 6);
    const end = plan.at(1);
    expect(end.lat).toBeCloseTo(to.lat, 6); expect(end.lng).toBeCloseTo(to.lng, 6); expect(end.dist).toBeCloseTo(to.dist, 9);
    for (let t = 0; t <= 1; t += 0.05) expect(plan.at(t).dist).toBeGreaterThanOrEqual(to.dist * 0.999);
    expect(plan.seconds).toBeGreaterThanOrEqual(1.2); expect(plan.seconds).toBeLessThanOrEqual(4.5);
  });

  it('rises between two far places so both stay in sight', () => {
    const a = { lat: 34, lng: -119, dist: 5 / KM, heading: 0, tilt: 0 }, b = { lat: 48.8, lng: 2.3, dist: 5 / KM, heading: 0, tilt: 0 };
    expect(flightPlan(a, b).at(0.5).dist * KM).toBeGreaterThan(3000);
  });

  it('frames a property so it fills most of the narrower side', () => {
    const d = frameDist(2.8, 45, 1440 / 900);
    expect(d * KM).toBeGreaterThan(7); expect(d * KM).toBeLessThan(10);
    expect(frameDist(2.8, 45, 390 / 844)).toBeGreaterThan(d); // a phone stands farther off
    const e = extent([[34.4, -119.2], [34.5, -119.2]]);
    expect(e.lat).toBeCloseTo(34.45, 2); expect(e.radiusKm).toBeCloseTo(5.56, 1);
  });

  it('looks straight down, north up, at the handoff height (the same view the globe controls had)', () => {
    const pose = groundPose({ ...BMR, dist: HANDOFF, heading: 0, tilt: 0 }, { pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3() });
    const above = latLngToVector3(BMR.lat, BMR.lng, EARTH_RADIUS + HANDOFF);
    expect(pose.pos.distanceTo(above)).toBeLessThan(1e-9);
    const north = latLngToVector3(BMR.lat + 0.01, BMR.lng).sub(pose.target).normalize();
    expect(pose.up.dot(north)).toBeGreaterThan(0.999);
    const leaning = groundPose({ ...BMR, dist: 1 / KM, heading: 0, tilt: Math.PI / 3 }, { pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3() });
    expect((leaning.pos.length() - EARTH_RADIUS) * KM).toBeCloseTo(0.5, 2); // leaning 60°: half the distance up
  });
});
