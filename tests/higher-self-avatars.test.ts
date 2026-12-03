import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {readPilotGlb,higherSelfClipNames} from '../src/lib/playground/avatar-pilot.mjs';
import manifest from '../src/data/higher-self-avatars.v1.json';
import {parseStockPreset,defaultStockPreset} from '../src/lib/playground/stock-preset.mjs';
// Checks the committed Higher Self GLBs against their manifest. Reproducible rebuild:
// node scripts/build-higher-self-avatars.mjs <pinned-source-dir> --check
type Doc={nodes:{name:string;mesh?:number;children?:number[]}[];skins:{joints:number[]}[];accessors:unknown[];images:unknown[];materials:{name:string;pbrMetallicRoughness:{metallicFactor?:number}}[];animations:{name:string}[];asset:{extras:{higherSelf:{accessories:string[]};rocketboxLicense:string}}};
describe('Higher Self avatar GLBs',()=>{
 for(const a of manifest.assets)it(a.id+' matches manifest, keeps the rig and fits jewellery to joints',()=>{
  const bytes=new Uint8Array(readFileSync('public'+a.path));
  expect(bytes.length).toBe(a.size);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(a.sha256);
  expect(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')).toBe(a.gitBlobSha);
  const d=readPilotGlb(bytes).doc as Doc;
  expect(d.animations.map(x=>x.name)).toEqual([...higherSelfClipNames]);
  expect(d.skins[0].joints).toHaveLength(80);
  expect(d.accessors.length).toBeLessThanOrEqual(512);expect(d.nodes.length).toBeLessThanOrEqual(256);expect(d.images.length).toBeLessThanOrEqual(16);
  const parent=(name:string)=>d.nodes.find(n=>n.children?.includes(d.nodes.findIndex(x=>x.name===name)))?.name;
  expect(parent('HigherSelf_Pendant')).toBe('Spine2');expect(parent('HigherSelf_PendantCord')).toBe('Spine2');expect(parent('HigherSelf_Cuff')).toBe('LeftForeArm');
  expect(d.materials.filter(m=>/_(body_linen|head)$/.test(m.name)).every(m=>m.pbrMetallicRoughness.metallicFactor===0)).toBe(true);
  expect(d.asset.extras.rocketboxLicense).toContain('Copyright (c) 2020 Microsoft');
  expect(parseStockPreset(defaultStockPreset(a.id)).stockId).toBe(a.id);
 });
});
