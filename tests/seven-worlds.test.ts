import {describe,it,expect} from 'vitest';
import manifest from '../src/data/seven-worlds.v1.json';
import {canWalk,nearPortal} from '../src/lib/playground/seven-worlds';
describe('seven world registry',()=>{it('has seven distinct assets and valid portal targets',()=>{expect(manifest.worlds).toHaveLength(7);expect(new Set(manifest.worlds.map(w=>w.model)).size).toBe(7);for(const w of manifest.worlds){expect(w.triangles).toBeLessThan(100000);expect(canWalk(w,w.spawn.x,w.spawn.z)).toBe(true);for(const p of w.portals)expect(manifest.worlds.some(v=>v.id===p.to)).toBe(true)}});it('blocks bounds and obstacles',()=>{const w=manifest.worlds[1];expect(canWalk(w,100,100)).toBe(false);expect(canWalk(w,-17,-11)).toBe(false);expect(nearPortal(w,-8,28)?.to).toBe('lemurian-sanctuary')})});
