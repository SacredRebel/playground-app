import {describe,it,expect} from 'vitest';
import {portalCommunities,portalTargets,portalProgress} from '../src/components/portal/portalTargets';
import {LEMURIA_WORLDS_URL as LEMURIA_WORLDS} from '../src/data/communities';
import type {Node} from '../src/hooks/useNodes';
const n=(o:Partial<Node>):Node=>({id:'x',name:'X',lat:0,lng:0,status:'concept',region:'europe',...o});
describe('community portal',()=>{
 it('counts the displayed default community but never claims entry from readiness alone',()=>{
  for(const character of [false,true])for(const community of [false,true])for(const purpose of [false,true]){
   expect(portalProgress(character,community,purpose)).toEqual([character,community,purpose,false]);
  }
 });
 it('offers Lemuria Worlds only for Lemuria and opens joining only for verified communities',()=>{
  const l=portalTargets(n({id:'lemuria',node_type:'network'}),'soil');
  expect(l.world).toBe(LEMURIA_WORLDS);expect(l.frame).toBe('/enter/lemuria');expect(l.missions).toBe('/missions?category=soil');expect(l.joinOpen).toBe(false);
  const v=portalTargets(n({status:'verified',node_type:'community'}),'');
  expect(v.world).toBeUndefined();expect(v.frame).toBeUndefined();expect(v.missions).toBe('/missions?region=europe');expect(v.joinOpen).toBe(true);
  expect(portalTargets(n({status:'verified'}),'').joinOpen).toBe(false);
 });
 it('lists top-level communities, most real first',()=>{
  const out=portalCommunities([n({id:'d',status:'demo'}),{...n({id:'p',status:'proposal'}),parent:'d'} as Node,n({id:'v',status:'verified'}),n({id:'c'})]);
  expect(out.map(x=>x.id)).toEqual(['v','c','d']);
 });
});
