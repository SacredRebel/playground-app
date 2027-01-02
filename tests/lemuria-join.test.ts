import {describe,expect,it,beforeEach} from 'vitest';
// Node test environment: a minimal localStorage and window for the device store.
const store=new Map<string,string>();
Object.assign(globalThis,{window:new EventTarget(),localStorage:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>void store.set(k,v),removeItem:(k:string)=>void store.delete(k),clear:()=>store.clear()}});
import {readDeviceMembership,writeDeviceMembership,clearDeviceMembership,LEMURIA_ID,rememberJoinIntent,takeJoinIntent,communityHome,joinProblem} from '../src/lib/playground/lemuria-membership';
import {accountReturn} from '../src/lib/playground/member-dashboard';
import {communityRegistry} from '../src/data/communities';

describe('Lemuria join',()=>{
 beforeEach(()=>localStorage.clear());
 it('keeps a device membership per account and clears it',()=>{
  expect(readDeviceMembership('user-a')).toBeNull();
  writeDeviceMembership('user-a','Verified community unavailable');
  expect(readDeviceMembership('user-a')?.serviceNote).toBe('Verified community unavailable');
  expect(readDeviceMembership('user-b')).toBeNull();
  expect(readDeviceMembership(null)).toBeNull();
  clearDeviceMembership('user-a');
  expect(readDeviceMembership('user-a')).toBeNull();
 });
 it('ignores a broken stored record',()=>{
  localStorage.setItem('playground-lemuria-membership-v1:user-a','{not json');
  expect(readDeviceMembership('user-a')).toBeNull();
 });
 it('returns a guest to the Lemuria join step once after sign-in, and only within an hour',()=>{
  expect(accountReturn('?next=join-lemuria')).toBe('/account');
  rememberJoinIntent();expect(takeJoinIntent()).toBe(true);expect(takeJoinIntent()).toBe(false);
  rememberJoinIntent();expect(takeJoinIntent(Date.now()+2*60*60*1000)).toBe(false);
 });
 it('opens Lemuria only: it is the one registry community with that id',()=>{
  expect(communityRegistry.filter(n=>n.id===LEMURIA_ID)).toHaveLength(1);
 });
 it('sends Lemuria in My communities to its dashboard, every other community to its card',()=>{
  expect(communityHome('lemuria')).toBe('/enter/lemuria');
  expect(communityHome('sulphur-mountain')).toBe('/node/sulphur-mountain');
  expect(communityHome('a b')).toBe('/node/a%20b');
 });
 it('gives Lemuria a map door on the Black Mountain twin',()=>{
  expect(communityRegistry.find(n=>n.id===LEMURIA_ID)?.mapUrl).toMatch(/^https:\/\/black-mountain-spatial\.vercel\.app\//);
 });
 it('explains a refused join without claiming it was saved',()=>{
  expect(joinProblem('Verified community unavailable')).toMatch(/not switched on.*Nothing was saved/);
  expect(joinProblem('Active account required')).toMatch(/Sign in again/);
  expect(joinProblem(undefined)).toMatch(/Nothing was saved/);
 });
});
