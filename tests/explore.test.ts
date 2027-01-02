import {describe,it,expect} from 'vitest';
import {presetFor,mapPoint} from '../src/lib/playground/explore';
import {isKind,mergeCommunities,worldsOf} from '../src/data/communities';
import {snapHeight} from '../src/components/kit/InPlace';
import {dockWidth} from '../src/components/kit/dock';
describe('explore',()=>{
 it('opens the old URLs with their preset view',()=>{expect(presetFor('/communities')).toEqual({view:'list',kind:'all'});expect(presetFor('/worlds')).toEqual({view:'list',kind:'worlds'});expect(presetFor('/portal').view).toBe('portal');expect(presetFor('/explore').view).toBe('list')});
 it('sorts communities into kinds without overlap between place-based and online',()=>{const all=mergeCommunities([]);for(const n of all)expect(isKind(n,'place')!==isKind(n,'online')).toBe(true);const worlds=all.filter(n=>isKind(n,'worlds')).map(n=>n.id);expect(worlds).toContain('lemuria');expect(worlds).toContain('lemuria-worlds');expect(worlds).not.toContain('lightbody-love');expect(worldsOf('lemuria')).toHaveLength(7)});
 it('maps latitude and longitude onto the flat map',()=>{expect(mapPoint(0,0)).toEqual({x:50,y:50});expect(mapPoint(90,-180)).toEqual({x:0,y:0});expect(mapPoint(-90,180)).toEqual({x:100,y:100})});
});
describe('card beside the globe',()=>{
 it('takes 460 px, and never more than 55 % of the page',()=>{expect(dockWidth(1294)).toBe(460);expect(dockWidth(600)).toBeCloseTo(330)});
 it('snaps the phone sheet open or to its peek, and closes it when dragged far down',()=>{expect(snapHeight(80)).toBe(88);expect(snapHeight(50)).toBe(30);expect(snapHeight(20)).toBe(30);expect(snapHeight(12)).toBe(0)});
});
