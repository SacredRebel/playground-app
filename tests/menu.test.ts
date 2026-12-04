import {describe,it,expect} from 'vitest';
import {menu,isNightPath} from '../src/lib/playground/navigation';
describe('unified menu',()=>{
 it("keeps Paul's eight destinations and the platform list, without duplicates",()=>{
  for(const role of [null,'participant','steward','admin'])for(const finance of [false,true]){
   const items=menu(role,finance).flatMap(g=>g.items);const labels=items.map(i=>i.label);
   for(const l of ['Globe Home','Avatar System','Explore Worlds','Projects','Create & Connect','Tools','Zomes','Settings','Dashboard','Missions','Communities','Create & build'])expect(labels).toContain(l);
   expect(new Set(items.map(i=>i.path)).size).toBe(items.length);
   expect(menu(role,finance)[0].items.length).toBeLessThanOrEqual(8);expect(menu(role,finance)[0].items.some(i=>i.label==='Steward')).toBe(false);
   expect(labels.includes('Wallet')).toBe(finance);expect(labels.includes('Steward')).toBe(role==='steward'||role==='admin');
  }
 });
 it('draws personal pages in the night shell, not the globe',()=>{expect(isNightPath('/missions/water-01')).toBe(true);expect(isNightPath('/')).toBe(false);expect(isNightPath('/missionsx')).toBe(false)});
});
