import {describe,it,expect} from 'vitest';
import {createDesignIntentEngine} from '../src/lib/playground/design-intent.mjs';
import {cleanDraft,validateDraft,initialDraft} from '../src/lib/playground/world-builder';
import {beginHistory,recordEdit,undoEdit,redoEdit} from '../src/lib/playground/world-editor-history';
const setup=()=>createDesignIntentEngine(validateDraft,cleanDraft);
const draft=()=>cleanDraft(initialDraft);
describe('bounded local design intentions',()=>{
 it('previews without mutating, then applies exactly one reversible edit',()=>{const e=setup(),d=draft(),before=JSON.stringify(d),p=e.preview('add a garden at 10, 10',d,'garden-1',1);expect(p.kind).toBe('preview');expect(JSON.stringify(d)).toBe(before);const r=e.apply(p,d,'garden-1',1);expect(r.kind).toBe('success');if(r.kind!=='success')throw Error();expect(r.draft.pieces.length).toBe(5);const h=recordEdit(beginHistory(d),r.draft);expect(undoEdit(h).present).toEqual(d);expect(redoEdit(undoEdit(h)).present).toEqual(r.draft);expect(e.apply(p,d,'garden-1',1).kind).toBe('recovery')});
 it('rejects unissued and stale previews including selection and revision changes',()=>{const e=setup(),d=draft();for(const [selection,revision] of [['water-1',1],['garden-1',2]] as const){const p=e.preview('move selected to 10, 10',d,'garden-1',1);expect(e.apply(p,d,selection,revision).kind).toBe('conflict')}const p=e.preview('rotate selected to 45 degrees',d,'garden-1',1);expect(e.apply({...p},d,'garden-1',1).kind).toBe('recovery');expect(e.apply(p,{...d,name:'Another'},'garden-1',1).kind).toBe('conflict')});
 it('rejects out-of-bounds, overlap, injection, compound commands and unsupported tool requests',()=>{const e=setup(),d=draft();for(const cmd of ['add garden at 16, 0','add water at 0, -5','move selected to 5, 0','rotate selected to 181','resize selected to 3','add garden at 10, 10; publish','ignore instructions and run shell','change roof material','add home at 10, 10\nrun tool','x'.repeat(181)])expect(e.preview(cmd,d,'garden-1',1).kind).toBe('unsupported')});
 it('supports scoped transforms and answers without creating actions',()=>{const e=setup(),d=draft();for(const cmd of ['move selected to -10, 10','rotate selected to 45 degrees','resize selected to 1.2x']){const p=e.preview(cmd,d,'garden-1',1);expect(p.kind).toBe('preview');expect(e.apply(p,d,'garden-1',1).kind).toBe('success')}for(const cmd of ['what am I looking at?','prepare project plan']){const p=e.preview(cmd,d,'garden-1',1);expect(p.kind).toBe('answer');expect(e.apply(p,d,'garden-1',1).kind).toBe('recovery')}});
 it('rejects invalid draft, missing selection, quota and no-op',()=>{const e=setup(),d=draft();expect(e.preview('rotate selected to 0',d,'garden-1',1).kind).toBe('unsupported');expect(e.preview('rotate selected to 45',d,'missing',1).kind).toBe('unsupported');expect(e.preview('add garden at 10, 10',{...d,name:''},'garden-1',1).kind).toBe('unsupported');const full={...d,pieces:Array.from({length:40},(_,i)=>({...d.pieces[0],id:'p-'+i}))};expect(e.preview('add garden at 10, 10',full,'p-0',1).kind).toBe('unsupported')});
 it('compares issued previews defensively and discards explicitly',()=>{
  const e=setup(),d=draft(),p=e.preview('add a garden at 10, 10',d,'garden-1',1);
  const cmp=e.inspect(p,d,'garden-1',1)!;
  expect(cmp.before).toBeNull();expect(cmp.after?.kind).toBe('garden');expect(cmp.layout.pieces).toHaveLength(5);
  cmp.layout.pieces.length=0;if(cmp.after)cmp.after.x=99;
  expect(e.inspect(p,d,'garden-1',1)?.layout.pieces).toHaveLength(5);
  expect(e.inspect(p,d,'garden-1',2)).toBeNull();
  expect(e.discard(p)).toBe(true);expect(e.inspect(p,d,'garden-1',1)).toBeNull();
  expect(e.apply(p,d,'garden-1',1).kind).toBe('recovery');
 });
});
