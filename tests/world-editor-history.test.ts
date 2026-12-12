import {describe,it,expect} from 'vitest';
import {initialDraft,validateDraft,cleanDraft} from '../src/lib/playground/world-builder';
import {beginHistory,recordEdit,undoEdit,redoEdit,groundPosition,duplicatePiece,transformPiece} from '../src/lib/playground/world-editor-history';
describe('V17 private layout editing',()=>{
 it('undoes and redoes transforms without altering the original draft',()=>{
  const h=beginHistory(initialDraft),p=h.present.pieces[0];
  const next={...h.present,pieces:[transformPiece(p,{x:9,z:2,rotation:90,scale:1.5}),...h.present.pieces.slice(1)]};
  const changed=recordEdit(h,next);
  expect(undoEdit(changed).present).toEqual(initialDraft);
  expect(redoEdit(undoEdit(changed)).present).toEqual(next);
  expect(h.present.pieces[0]).toEqual(p);
 });
 it('undoes deletion and duplication and discards redo after a new edit',()=>{
  const h=beginHistory(initialDraft);
  const dup=duplicatePiece(h.present,h.present.pieces[0].id,'new-piece');
  expect(dup.pieces).toHaveLength(5);
  const added=recordEdit(h,dup);
  const removed=recordEdit(added,{...dup,pieces:dup.pieces.filter(p=>p.id!=='new-piece')});
  expect(undoEdit(removed).present).toEqual(dup);
  const back=undoEdit(added);
  expect(recordEdit(back,{...back.present,name:'New name'}).future).toEqual([]);
 });
 it('bounds history, ignores no-op and rejects invalid geometry',()=>{
  let h=beginHistory(initialDraft);
  expect(recordEdit(h,h.present)).toBe(h);
  expect(recordEdit(h,{...h.present,pieces:[{...h.present.pieces[0],x:99}]})).toBe(h);
  for(let i=0;i<55;i++)h=recordEdit(h,{...h.present,name:'Edit '+i});
  expect(h.past).toHaveLength(40);
 });
 it('snaps valid ground points and rejects nonfinite or out of bounds placement',()=>{
  expect(groundPosition(2.4,-3.6,true)).toEqual({x:2,z:-4});
  expect(groundPosition(2.34,-3.64,false)?.x).toBeCloseTo(2.3);
  expect(groundPosition(15.01,0,true)).toBeNull();
  expect(groundPosition(NaN,0,true)).toBeNull();
 });
 it('clamps transforms and does not accept NaN',()=>{
  const p=initialDraft.pieces[0];
  expect(transformPiece(p,{x:100,z:-100,rotation:500,scale:0})).toMatchObject({x:15,z:-15,rotation:180,scale:.5});
  expect(transformPiece(p,{x:NaN})).toBe(p);
 });
 it('duplicates only with valid distinct IDs and spare quota',()=>{
  const d=initialDraft,p=d.pieces[0];
  expect(duplicatePiece(d,p.id,p.id)).toBe(d);
  expect(duplicatePiece(d,p.id,'bad id')).toBe(d);
  expect(duplicatePiece(d,'absent','new')).toBe(d);
  const full={...d,pieces:Array.from({length:40},(_,i)=>({...p,id:'p-'+i}))};
  expect(duplicatePiece(full,'p-0','new')).toBe(full);
  const next=duplicatePiece(d,p.id,'new-piece');
  expect(next.pieces).toHaveLength(5);
  expect(validateDraft(next)).toBe(true);
  expect(cleanDraft(JSON.parse(JSON.stringify(next)))).toEqual(next);
 });
 it('allows editing an empty name without allowing save or export',()=>{
  const h=beginHistory(initialDraft);
  const blank=recordEdit(h,{...h.present,name:''});
  expect(blank.present.name).toBe('');
  expect(validateDraft(blank.present)).toBe(false);
  expect(undoEdit(blank).present).toEqual(initialDraft);
 });
});
