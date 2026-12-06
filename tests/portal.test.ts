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
 it('keeps embedded world destinations pinned even if a node supplies a different URL',()=>{
  for(const id of ['lemuria','lemuria-worlds']){
   const target=portalTargets(n({id,worldsUrl:'https://unexpected.example/'}),'');
   expect(target.world).toBe(LEMURIA_WORLDS);
   expect(target.frame).toBe('/enter/lemuria');
  }
 });
 it('allows only safe external world links, never arbitrary embedded worlds',()=>{
  for(const worldsUrl of ['javascript:alert(1)','http://world.example','//world.example','https://','https://user:pass@world.example','https://world.example\\evil','https://world.example/with space']){
   const target=portalTargets(n({worldsUrl}),'');
   expect(target.world).toBeUndefined();
   expect(target.frame).toBeUndefined();
  }
  const target=portalTargets(n({worldsUrl:'https://world.example/visit'}),'');
  expect(target.world).toBe('https://world.example/visit');
  expect(target.frame).toBeUndefined();
 });
 it('does not send online communities to a nonexistent geographic region',()=>{
  expect(portalTargets(n({online:true,region:'online'}),'').missions).toBe('/missions');
  expect(portalTargets(n({online:true,region:'online'}),'soil').missions).toBe('/missions?category=soil');
  expect(portalTargets(n({region:'online'}),'').missions).toBe('/missions');
 });
 it('excludes explicitly non-community nodes from the community portal',()=>{
  const nodes=[n({id:'person',node_type:'person',status:'verified'}),n({id:'land',node_type:'property'}),n({id:'project',node_type:'project'}),n({id:'network',node_type:'network'}),n({id:'online',node_type:'online'}),n({id:'community',node_type:'community'})];
  expect(portalCommunities(nodes).map(x=>x.id)).toEqual(['network','online','community']);
 });
 it('lists top-level communities, most real first',()=>{
  const out=portalCommunities([n({id:'d',status:'demo'}),{...n({id:'p',status:'proposal'}),parent:'d'} as Node,n({id:'v',status:'verified'}),n({id:'c'})]);
  expect(out.map(x=>x.id)).toEqual(['v','c','d']);
 });
});
