import { describe, it, expect } from 'vitest';
import { communityRegistry, mergeCommunities, onlineCommunities, lemuriaWorlds, worldUrl } from '../src/data/communities';
import { latLngToVector3, arcPoints, nodeVector, ORBIT_RADIUS } from '../src/components/globe/geo';

describe('community registry', () => {
  it('places Lemuria at Black Mountain Ranch and keeps every place under it', () => {
    const lemuria = communityRegistry.find(n => n.id === 'lemuria')!;
    const bmr = communityRegistry.find(n => n.id === 'black-mountain-ranch')!;
    expect([lemuria.lat, lemuria.lng]).toEqual([bmr.lat, bmr.lng]);
    expect(bmr.status).toBe('proposal');
    expect(communityRegistry.filter(n => n.parent).every(n => n.parent === 'lemuria')).toBe(true);
    expect(communityRegistry.some(n => n.status === 'verified')).toBe(false);
  });
  it('replaces database pins with real coordinates, keeps a verified status and other rows', () => {
    const merged = mergeCommunities([
      { id: 'lemuria', name: 'Lemuria Life network', lat: 40, lng: -110, status: 'verified', region: 'north-america', mission: 'From the database' },
      { id: 'other', name: 'Other', lat: 50, lng: 15, status: 'demo', region: 'europe' },
    ]);
    const lemuria = merged.find(n => n.id === 'lemuria')!;
    expect(lemuria.name).toBe('Lemuria');
    expect(lemuria.lat).toBeCloseTo(34.424, 2);
    expect(lemuria.status).toBe('verified');
    expect(lemuria.mission).toBe('From the database');
    expect(merged.filter(n => n.id === 'lemuria')).toHaveLength(1);
    expect(merged.some(n => n.id === 'other')).toBe(true);
    expect(mergeCommunities([]).find(n => n.id === 'lemuria')!.status).toBe('concept');
  });
});

describe('globe geometry', () => {
  it('maps latitude and longitude to the sphere texture layout', () => {
    expect(latLngToVector3(0, 0).toArray().map(v => +v.toFixed(6))).toEqual([3, 0, 0]);
    expect(latLngToVector3(90, 0).y).toBeCloseTo(3);
    expect(latLngToVector3(0, -90).z).toBeCloseTo(3);
  });
  it('lifts arcs off the surface and ends them at both nodes', () => {
    const a = latLngToVector3(34.4, -119.2), b = latLngToVector3(50, 15), pts = arcPoints(a, b);
    expect(pts[0].distanceTo(a)).toBeLessThan(0.05);
    expect(pts[pts.length - 1].distanceTo(b)).toBeLessThan(0.05);
    expect(pts[32].length()).toBeGreaterThan(3.2);
  });
});

describe('online communities', () => {
  it('float on the satellite ring and never get a real location', () => {
    const merged = mergeCommunities([]);
    const online = merged.filter(n => n.online);
    expect(online.map(n => n.id).sort()).toEqual(onlineCommunities.map(n => n.id).sort());
    for (const n of online) { expect(n.lat).toBe(0); expect(nodeVector(n).length()).toBeCloseTo(ORBIT_RADIUS); expect(n.status).toBe('concept'); }
    expect(onlineCommunities.every(n => n.lat === undefined || n.lat === 0)).toBe(true);
  });
  it('links Lemuria Worlds to Lemuria only, with an arc that reaches the ring', () => {
    const merged = mergeCommunities([]);
    const lw = merged.find(n => n.id === 'lemuria-worlds')!, lemuria = merged.find(n => n.id === 'lemuria')!;
    expect(lw.parent).toBe('lemuria');
    expect(merged.filter(n => n.online && n.parent).map(n => n.id)).toEqual(['lemuria-worlds']);
    const a = nodeVector(lemuria), b = nodeVector(lw), pts = arcPoints(a, b);
    expect(pts[0].distanceTo(a)).toBeLessThan(0.05);
    expect(pts[pts.length - 1].distanceTo(b)).toBeLessThan(0.05);
  });
  it("opens Lemuria's seven worlds in lemuria-worlds, deep where it has a route", () => {
    expect(lemuriaWorlds).toHaveLength(7);
    expect(lemuriaWorlds.map(worldUrl).filter(u => !u.endsWith('/worlds/gallery')).map(u => new URL(u).pathname).sort()).toEqual(['/worlds/black-mountain', '/worlds/future-earth', '/worlds/lemurian-sanctuary']);
  });
});
