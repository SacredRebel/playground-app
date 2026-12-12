import {describe,it,expect} from 'vitest';
import {evolutionPaths,parseVerifiedProgress,pathSkills} from '../src/lib/playground/evolution';

const verified={verifiedXp:100,rank:'Sprout',badges:['First Step'],skills:{education:1,water:1},streak:1,distinctDays:1,completedCount:2,activeCount:0};
describe('evolution evidence boundaries',()=>{
 it('accepts the canonical result and ignores unrelated private or client fields',()=>{
  expect(parseVerifiedProgress({...verified,reflection:'private',tokenBalance:900})).toEqual(verified);
 });
 it('preserves a genuine server zero, distinct from missing data',()=>{
  const zero={verifiedXp:0,rank:'Seed',badges:[],skills:{},streak:0,distinctDays:0,completedCount:0,activeCount:0};
  expect(parseVerifiedProgress(zero)).toEqual(zero);
  expect(parseVerifiedProgress(null)).toBeNull();
 });
 it('rejects malformed or contradictory results',()=>{
  for(const bad of [undefined,{},[],{...verified,verifiedXp:-1},{...verified,verifiedXp:100.5},{...verified,verifiedXp:Infinity},{...verified,rank:'Guardian'},{...verified,activeCount:undefined},{...verified,skills:{water:3}},{...verified,skills:{water:'1'}},{...verified,skills:[]},{...verified,badges:['First Step','First Step']},{...verified,streak:2},{...verified,distinctDays:3}])expect(parseVerifiedProgress(bad)).toBeNull();
 });
 it('keeps all six paths distinct and never infers missing achievements',()=>{
  expect(evolutionPaths.map(p=>p.id)).toEqual(['learning','creativity','regeneration','community','personal','exploration']);
  for(const path of evolutionPaths)expect(pathSkills(path,null)).toEqual([]);
  expect(pathSkills(evolutionPaths[0],verified)).toEqual([{category:'education',count:1}]);
  expect(pathSkills(evolutionPaths[4],verified)).toEqual([]);
  expect(pathSkills(evolutionPaths[5],verified)).toEqual([]);
 });
 it('reports each category independently without creating XP or aggregate counts',()=>{
  expect(pathSkills(evolutionPaths[2],verified)).toEqual([{category:'soil',count:0},{category:'water',count:1},{category:'biodiversity',count:0},{category:'energy',count:0},{category:'land',count:0}]);
 });
});
