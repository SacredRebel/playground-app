import {describe,expect,it} from 'vitest';
import {createConnectSendRecovery} from '../src/lib/playground/connect-send-recovery';
import type {Snapshot,Thread,Message} from '../src/lib/playground/connect-snapshot';

const thread:Thread={id:'room-a',kind:'group',title:'Fixture',scheduledAt:null,state:'active',owner:true,unread:0};
const other:Thread={...thread,id:'room-b'};
function snapshot(threads:Thread[],selected:string|null=null,messages:Message[]=[]):Snapshot{
 return {threads,thread:selected,messages,contacts:[],blocks:[],code:'fixture',preferences:{allowRequests:true,showOnline:false,notifyInApp:true}};
}
function fixture(){let count=0;return createConnectSendRecovery(()=>String(++count));}
function message(id:string,text='Hello',mine=true):Message{return {id,text,mine,name:'Fixture',at:1};}

describe('Connect uncertain send recovery',()=>{
 it('keeps the same ID through ambiguous retries and rejects edited payloads',()=>{
  const r=fixture(),first=r.prepare(thread.id,'Hello');
  expect(r.prepare(thread.id,'Hello')).toEqual(first);
  expect(r.prepare(thread.id,'Changed')).toBeNull();
  expect(r.get(thread.id)).toEqual(first);
 });
 it('does not mistake a successful list with no matching receipt for delivery',()=>{
  const r=fixture(),first=r.prepare(thread.id,'Hello')!;
  expect(r.reconcile(snapshot([thread],thread.id)).confirmed).toEqual([]);
  expect(r.get(thread.id)).toEqual(first);
 });
 it('confirms an exact own message only within its authorized selected thread',()=>{
  const r=fixture(),first=r.prepare(thread.id,'Hello')!;
  expect(r.reconcile(snapshot([thread,other],other.id,[message(first.id)])).confirmed).toEqual([]);
  expect(r.reconcile(snapshot([thread],thread.id,[message(first.id,'Other')])).confirmed).toEqual([]);
  expect(r.reconcile(snapshot([thread],thread.id,[message(first.id,'Hello',false)])).confirmed).toEqual([]);
  expect(r.reconcile(snapshot([thread],thread.id,[message(first.id)])).confirmed).toEqual([first]);
  expect(r.get(thread.id)).toBeUndefined();
 });
 it('preserves an unresolved retry while switching authorized conversations',()=>{
  const r=fixture(),a=r.prepare(thread.id,'Hello')!,b=r.prepare(other.id,'Elsewhere')!;
  r.reconcile(snapshot([thread,other],other.id,[message(b.id,'Elsewhere')]));
  expect(r.get(thread.id)).toEqual(a);expect(r.get(other.id)).toBeUndefined();
 });
 it('clears retry authority on removal or pending membership',()=>{
  const r=fixture(),a=r.prepare(thread.id,'Hello')!;
  expect(r.reconcile(snapshot([{...thread,state:'pending'}])).inaccessible).toEqual([a]);
  expect(r.get(thread.id)).toBeUndefined();
  const b=r.prepare(other.id,'Hello')!;
  expect(r.reconcile(snapshot([])).inaccessible).toEqual([b]);
 });
 it('requires exact explicit discard and never recycles an old ID',()=>{
  const r=fixture(),first=r.prepare(thread.id,'Hello')!;
  expect(r.discard(thread.id,'old')).toBe(false);
  expect(r.discard(thread.id,first.id)).toBe(true);
  const next=r.prepare(thread.id,'Changed')!;
  expect(next.id).not.toBe(first.id);
  expect(r.discard(thread.id,first.id)).toBe(false);
 });
 it('keeps distinct mounted account instances isolated and refuses blank text',()=>{
  const first=fixture(),second=fixture();
  expect(first.prepare(thread.id,'  ')).toBeNull();
  first.prepare(thread.id,'Hello');
  expect(second.get(thread.id)).toBeUndefined();
 });
});
