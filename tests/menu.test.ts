import {describe,it,expect} from 'vitest';
import {menu,places,crumbsFor,nextStepFor,footerLinks,placeKey} from '../src/lib/playground/navigation';
import {memberSections,quickLinks} from '../src/lib/playground/member-dashboard';
describe('unified menu',()=>{
 it("keeps Paul's eight destinations and the platform list, without duplicates",()=>{
  for(const role of [null,'participant','steward','admin'])for(const finance of [false,true]){
   const items=menu(role,finance).flatMap(g=>g.items);const labels=items.map(i=>i.label);
   for(const l of ['Globe Home','Avatar System','Explore','Projects','Create & Connect','Tools','Zomes','Settings','Dashboard','Missions','Create & build'])expect(labels).toContain(l);
   expect(new Set(items.map(i=>i.path)).size).toBe(items.length);
   expect(menu(role,finance)[0].items.length).toBeLessThanOrEqual(8);expect(menu(role,finance)[0].items.some(i=>i.label==='Steward')).toBe(false);
   expect(labels.includes('Wallet')).toBe(finance);expect(labels.includes('Steward')).toBe(role==='steward'||role==='admin');
  }
 });
 it('gives every page a breadcrumb from Playground and a next step that exists',()=>{
  for(const k of Object.keys(places)){const path=k.replace(':id','x');const c=crumbsFor(path);expect(c[0]).toEqual({to:'/',label:'Playground'});expect(c.at(-1)!.label).toBe(places[k].label);
   const n=nextStepFor(path)!;expect(n.to).not.toBe(path);expect(n.to==='/'||placeKey(n.to)).toBeTruthy()}
  expect(crumbsFor('/node/lemuria','Lemuria').map(c=>c.label)).toEqual(['Playground','Explore','Communities','Lemuria']);
  expect(placeKey('/missionsx')).toBeNull();
 });
 it('keeps every page within two taps of the Dashboard',()=>{
  for(const finance of [false,true]){
   const oneTap=new Set([...memberSections.map(s=>s.path.split('#')[0]),...quickLinks(finance).map(q=>q.path),...footerLinks.map(f=>f.path),...menu(null,finance).flatMap(g=>g.items).map(i=>i.path.split('#')[0])]);
   for(const [k,p] of Object.entries(places)){if(p.staff||k.includes(':id')||(p.finance&&!finance))continue;expect(oneTap.has(k)||oneTap.has(p.parent??''),k).toBe(true)}
  }
 });
});
