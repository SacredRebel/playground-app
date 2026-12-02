import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {approvedComponents,componentFootprint} from '../src/lib/playground/world-components';
import {initialDraft,cleanDraft,validateDraft,type Piece} from '../src/lib/playground/world-builder';
import {assetForPiece} from '../src/lib/playground/world-asset-catalog';
import {footprintBlocks} from '../src/lib/playground/world-footprints';
const bench:Piece={id:'bench',kind:'learning',x:0,z:0,rotation:90,scale:1,componentId:'ll-component-bench'};
const bridge:Piece={...bench,id:'bridge',x:4,componentId:'ll-component-bridge'};
describe('persistent approved components',()=>{
 it('roundtrips distinct same-kind components and old layouts',()=>{const d={...initialDraft,pieces:[bench,bridge]};expect(cleanDraft(JSON.parse(JSON.stringify(d)))).toEqual(d);expect(cleanDraft(initialDraft)).toEqual(initialDraft);expect(assetForPiece(bench,d.pieces,{learning:'private'})).toBeUndefined()});
 it('rejects unknown, mismatched and remote references',()=>{for(const componentId of ['ll-component-missing','ll-component-column','https://untrusted.invalid/a.glb',null])expect(validateDraft({...initialDraft,pieces:[{...bench,componentId}]})).toBe(false)});
 it('uses authored dimensions and allows walking on level paving',()=>{const f=componentFootprint(bench)!;expect(f.width).toBeCloseTo(1.8);expect(footprintBlocks(bench,{x:0,z:.8},f)).toBe(true);expect(footprintBlocks(bench,{x:1,z:0},f)).toBe(false);const path={...bench,componentId:'ll-component-path'};expect(footprintBlocks(path,{x:0,z:0},componentFootprint(path))).toBe(false)});
 it('keeps the server catalog allowlist in sync',()=>{const sql=readFileSync('supabase/schema-drafts/world-drafts.sql','utf8');for(const a of approvedComponents)expect(sql).toContain("when '"+a.id+"' then '"+a.kind+"'");expect([...sql.matchAll(/when 'll-component-[^']+' then/g)]).toHaveLength(approvedComponents.length)});
});
