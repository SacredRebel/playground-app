import {describe,it,expect} from 'vitest';
import manifest from '../src/data/seven-worlds.v1.json';
import {xrWorld,canWalk as sevenWalk,toPreview,fromPreview,worldActivityId} from '../src/lib/playground/seven-worlds';
import {canWalk,walk} from '../src/lib/playground/sanctuary';
import {teleportDestination,teleportOffset,horizontalSurface} from '../src/lib/playground/sanctuary-xr';
import {terrainGrid,localToProjected} from '../src/lib/playground/terrain-grid';
import {conceptOverlay,conceptMarkers,projectedToLocal,sampleTerrain} from '../src/lib/playground/terrain-concept';
import {activities} from '../src/lib/playground/world-activities';
describe('unified spatial Earth',()=>{
 it('adapts all seven collider manifests without moving coordinates',()=>{for(const w of manifest.worlds){const m=xrWorld(w,manifest.worlds);expect(canWalk(m,w.spawn)).toBe(true);expect(m.portals).toHaveLength(w.portals.length);for(let x=-w.bound;x<=w.bound;x+=2)for(let z=-w.bound;z<=w.bound;z+=2)expect(canWalk(m,{x,z})).toBe(sevenWalk(w,x,z));expect(canWalk(m,{x:w.bound,z:0})).toBe(false);const offset=teleportOffset(w.spawn,{x:0,z:0});expect(teleportDestination(m,{x:0,y:1.6,z:0},{x:0,y:-1,z:0},offset)).toEqual(w.spawn);expect(teleportDestination(m,{x:0,y:1.6,z:0},{x:0,y:1,z:0},offset)).toBeNull();expect(canWalk(m,walk(m,w.spawn,100,0))).toBe(true);const preview=toPreview(w,w.spawn);expect(Math.abs(preview.z)).toBeLessThanOrEqual(7);expect(fromPreview(w,preview).z).toBeCloseTo(w.spawn.z)}});
 it('maps four educational worlds to canonical learning activities',()=>{for(const id of ['living-gardens','water-sanctuary','house-of-wisdom','community-circle'])expect(activities.some(a=>a.id===worldActivityId(id))).toBe(true);expect(worldActivityId('future-earth')).toBeUndefined()});
 it('rejects vertical and invalid AR hits',()=>{expect(horizontalSurface([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])).toBe(true);expect(horizontalSurface(new Array(16).fill(0))).toBe(false)});
 const g=terrainGrid({schema:'playground-terrain-grid/v1',source:'synthetic test only',license:'test',date:'2026-12-02',horizontalCRS:'EPSG:26911',verticalDatum:'test',origin:{easting:100,northing:200},step:2,cols:2,rows:2,heights:[10,12,14,20]});
 const p={schema:'lemuria-bmr-concept-points/v1',source:'synthetic test only',horizontalCRS:g.horizontalCRS,verticalDatum:g.verticalDatum,points:[{id:'residences',easting:101,northing:201},{id:'culture',easting:102,northing:202}]};
 it('projects east/north correctly, samples mesh diagonal and filters phases',()=>{expect(projectedToLocal(g,101,201)).toEqual({x:1,z:-1});expect(localToProjected(g,1,-1)).toEqual({easting:101,northing:201});expect(sampleTerrain(g,1,-1)).toBe(13);expect(sampleTerrain(g,1.5,-1.5)).toBe(16.5);expect(sampleTerrain(g,2,-2)).toBe(20);const o=conceptOverlay(p,g);expect(conceptMarkers(g,o,1).map(x=>x.id)).toEqual(['residences']);expect(conceptMarkers(g,o,3).map(x=>x.id)).toEqual(['residences','culture']);expect(conceptMarkers(g,o,3)[0].y).toBe(3)});
 it('rejects out-of-bounds, unknown, duplicate or incompatible reference points',()=>{for(const bad of [{...p,horizontalCRS:'EPSG:4326'},{...p,verticalDatum:'different'},{...p,points:[{...p.points[0],easting:999}]},{...p,points:[{...p.points[0],id:'unknown'}]},{...p,points:[p.points[0],p.points[0]]}])expect(()=>conceptOverlay(bad,g)).toThrow()});
});
