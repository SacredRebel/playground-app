import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { HANDOFF, KM, extent, flightPlan, frameDist, groundPose, lookFor } from '../src/components/globe/groundView';
import { EARTH_RADIUS, latLngToVector3 } from '../src/components/globe/geo';
import { DRONE_TILT, decodeTerrarium, droneNear, heightAt } from '../src/components/globe/terrain';
import { outlineAt, outlinePoints } from '../src/components/globe/CommunityOutlines';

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

  it('frames a property so it fills most of the free space', () => {
    const d = frameDist(2.8, 45, 900, 600); // 600 px free beside a docked card
    expect(d * KM).toBeGreaterThan(12); expect(d * KM).toBeLessThan(13);
    expect(frameDist(2.8, 45, 900, 300)).toBeCloseTo(2 * d, 9); // half the room: twice as far
  });

  it('looks beside the place so it sits in the middle of the free space', () => {
    const d = 12 / KM, at = lookFor(BMR, -230, 40, d, 45, 900); // free space's middle 230 px left, 40 px down
    expect(at.lng).toBeGreaterThan(BMR.lng); // looking east of it puts it left of the middle
    expect(at.lat).toBeGreaterThan(BMR.lat); // looking north of it puts it below
    const perPx = (2 * 12 * Math.tan(Math.PI / 8)) / 900; // km per px
    expect((at.lat - BMR.lat) * 111.19).toBeCloseTo(40 * perPx, 2);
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

describe('the drone view (round 5, C)', () => {
  it('leans over only in the last part of the flight, and straightens up first on the way back', () => {
    const top = { ...BMR, dist: 400 / KM, heading: 0, tilt: 0 }, leaned = { ...BMR, dist: 19 / KM, heading: 0, tilt: DRONE_TILT };
    const down = flightPlan(top, leaned);
    expect(down.at(0.5).tilt).toBe(0);
    expect(down.at(1).tilt).toBeCloseTo(DRONE_TILT, 6);
    const up = flightPlan(leaned, top);
    expect(up.at(0.45).tilt).toBeCloseTo(0, 6);
  });
  it('reads Terrarium heights (R*256 + G + B/256 - 32768 m)', () => {
    expect(decodeTerrarium(128, 0, 0)).toBe(0);
    expect(decodeTerrarium(130, 112, 128)).toBeCloseTo(624.5, 6);
  });
  it('offers the drone view near a community with lines only, and never asks for the visitor\'s place', () => {
    expect(droneNear(34.42, -119.2)?.id).toBeTruthy();
    expect(droneNear(48.85, 2.35)).toBeNull();
    expect(heightAt(34.42, -119.2)).toBe(0); // nothing loaded: flat, no request made by asking
  });
});

describe('a click on the land (round 5, D)', () => {
  it('finds the property whose recorded lines hold the point, and nothing outside them', () => {
    const pts = outlinePoints.get('black-mountain-ranch')!;
    const mid = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
    expect(outlineAt(mid[0], mid[1])).toBe('black-mountain-ranch');
    expect(outlineAt(48.85, 2.35)).toBeNull();
  });
});
