import {describe,it,expect} from 'vitest';
import manifest from '../public/worlds/lemurian-sanctuary/manifest.json';
import {canWalk,walk,type SanctuaryManifest} from '../src/lib/playground/sanctuary';
import {horizontalSurface,teleportDestination,teleportOffset,TABLETOP_SCALE} from '../src/lib/playground/sanctuary-xr';
const m=manifest as SanctuaryManifest;
describe('sanctuary spatial pilot',()=>{
 it('reuses a valid asset spawn and blocks water and out of bounds',()=>{expect(canWalk(m,m.spawn)).toBe(true);expect(canWalk(m,{x:20,z:0})).toBe(false);expect(canWalk(m,{x:100,z:0})).toBe(false);expect(walk(m,{x:14,z:0},6,0).x).toBeLessThan(15)});
 it('only accepts finite, approximately horizontal hits',()=>{const a=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,-1,1];expect(horizontalSurface(a)).toBe(true);a[5]=0;expect(horizontalSurface(a)).toBe(false);a[5]=1;a[12]=NaN;expect(horizontalSurface(a)).toBe(false);expect(TABLETOP_SCALE).toBeCloseTo(1/65)});
 it('maps a ray into the world, respects colliders and range',()=>{const o={x:0,y:1.6,z:0},d={x:0,y:-.8,z:-1},offset={x:0,z:-27};expect(teleportDestination(m,o,d,offset)).toEqual({x:0,z:25});expect(teleportDestination(m,o,{x:0,y:1,z:0},offset)).toBeNull();expect(teleportDestination(m,o,{x:0,y:-.1,z:-1},offset)).toBeNull();expect(teleportDestination(m,{x:20,y:2,z:0},{x:0,y:-1,z:0},{x:0,z:0})).toBeNull();expect(teleportDestination(m,{x:0,y:2,z:0},{x:0,y:-1,z:0},{x:0,z:100})).toBeNull()});
 it('preserves physical head offset when teleporting',()=>{expect(teleportOffset({x:4,z:7},{x:.5,z:-.2})).toEqual({x:-3.5,z:-7.2})});
});
