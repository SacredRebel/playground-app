import {afterEach,describe,expect,it,vi} from 'vitest';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {parseCharacter} from '../src/character/character-store';
import {circleBounds,stepToward} from '../src/character/walk';
import {fetchLook} from '../src/character/outfits';
import {dyeChannels} from '../src/character/dye';
import {naturalColors} from '../src/character/types';

describe('character kit',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('imports nothing outside its own folder, so another app can pin it',()=>{
  const files=readdirSync('src/character',{recursive:true}).map(String).filter(f=>/\.(tsx?|mjs|mts)$/.test(f));
  expect(files.length).toBeGreaterThan(10);
  const outside=files.flatMap(f=>[...readFileSync(join('src/character',f),'utf8').matchAll(/from\s*'([^']+)'/g)].map(m=>m[1]).filter(from=>from.startsWith('..')||from.startsWith('@/')).map(from=>f+' -> '+from));
  expect(outside).toEqual([]);
 });
 it('keeps only a valid saved character',()=>{
  expect(parseCharacter(null).body).toBeNull();
  expect(parseCharacter({version:1,body:'dragon',preset:{height:99}})).toEqual({version:1,body:null,preset:null});
  expect(parseCharacter({version:1,body:'figure',preset:null}).body).toBe('figure');
 });
 it('walks diagonals no faster and stays on walkable ground',()=>{
  const free=stepToward({x:0,z:0},['w','d'],1,p=>p);
  expect(Math.hypot(free.x,free.z)).toBeCloseTo(1);
  expect(stepToward({x:2,z:0},['d'],1,circleBounds(2))).toEqual({x:2,z:0});
  expect(stepToward({x:1,z:1},['q'],1,p=>p)).toEqual({x:1,z:1});
 });
 it('refuses a look that is not a GLB',async()=>{
  vi.stubGlobal('fetch',async()=>new Response('version https://git-lfs'));
  await expect(fetchLook({id:'a',label:'A',url:'/a.glb'})).rejects.toThrow('not a GLB');
 });
 it('dyes only what differs from the natural look',()=>{
  expect(dyeChannels('head',naturalColors)).toEqual([null,null,null]);
  expect(dyeChannels('body',{...naturalColors,outfit:'#ff0000'})).toEqual([null,null,'#ff0000']);
  expect(dyeChannels('opacity',{...naturalColors,hair:'#ff0000'})).toEqual([null,'#ff0000',null]);
 });
});
