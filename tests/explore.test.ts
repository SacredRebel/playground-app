import {describe,it,expect} from 'vitest';
import {presetFor,mapPoint} from '../src/lib/playground/explore';
import {isKind,mergeCommunities,worldsOf} from '../src/data/communities';
import {clampMove,snapHeight} from '../src/components/kit/FloatingCard';
describe('explore',()=>{
 it('opens the old URLs with their preset view',()=>{expect(presetFor('/communities')).toEqual({view:'list',kind:'all'});expect(presetFor('/worlds')).toEqual({view:'list',kind:'worlds'});expect(presetFor('/portal').view).toBe('portal');expect(presetFor('/explore').view).toBe('list')});
 it('sorts communities into kinds without overlap between place-based and online',()=>{const all=mergeCommunities([]);for(const n of all)expect(isKind(n,'place')!==isKind(n,'online')).toBe(true);const worlds=all.filter(n=>isKind(n,'worlds')).map(n=>n.id);expect(worlds).toContain('lemuria');expect(worlds).toContain('lemuria-worlds');expect(worlds).not.toContain('lightbody-love');expect(worldsOf('lemuria')).toHaveLength(7)});
 it('maps latitude and longitude onto the flat map',()=>{expect(mapPoint(0,0)).toEqual({x:50,y:50});expect(mapPoint(90,-180)).toEqual({x:0,y:0});expect(mapPoint(-90,180)).toEqual({x:100,y:100})});
});
describe('floating card',()=>{
 it('keeps at least 80 px of the card on screen, its grip never above the top',()=>{const r={left:964,top:176,width:460,height:600};expect(clampMove(5000,-5000,r,1440,900)).toEqual([396,-176]);expect(clampMove(-5000,5000,r,1440,900)).toEqual([-1344,644]);expect(clampMove(10,20,r,1440,900)).toEqual([10,20])});
 it('snaps the phone sheet open or to its peek, and closes it when dragged far down',()=>{expect(snapHeight(80)).toBe(88);expect(snapHeight(50)).toBe(30);expect(snapHeight(20)).toBe(30);expect(snapHeight(12)).toBe(0)});
});
