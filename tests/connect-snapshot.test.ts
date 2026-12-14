import {describe,it,expect} from 'vitest';
import {parseConnectSnapshot} from '../src/lib/playground/connect-snapshot';
const id='11111111-1111-1111-1111-111111111111', other='22222222-2222-2222-2222-222222222222';
const snapshot={code:id,contacts:[],threads:[],thread:null,messages:[],blocks:[],preferences:{allowRequests:true,showOnline:false,notifyInApp:true}};
const thread={id,kind:'group',title:'Test group',scheduledAt:null,state:'active',owner:true,unread:0};
const message={id:other,mine:false,name:'Member fixture',text:'Test only',at:1760000000000};
describe('Connect V2 projection',()=>{
 it('accepts exact empty response',()=>expect(parseConnectSnapshot(snapshot)).toEqual(snapshot));
 it('rejects older B-11 response shape instead of inventing preferences',()=>expect(()=>parseConnectSnapshot({code:id,contacts:[],threads:[],thread:null,messages:[]})).toThrow());
 it('rejects extra private fields and invalid nested flags',()=>{
  expect(()=>parseConnectSnapshot({...snapshot,email:'fixture'})).toThrow();
  expect(()=>parseConnectSnapshot({...snapshot,preferences:{...snapshot.preferences,showOnline:'false'}})).toThrow();
 });
 it('accepts an authorized message and rejects nonmember or pending message projections',()=>{
  expect(parseConnectSnapshot({...snapshot,thread:id,threads:[thread],messages:[message]}).messages).toEqual([message]);
  expect(()=>parseConnectSnapshot({...snapshot,thread:id,messages:[message]})).toThrow();
  expect(()=>parseConnectSnapshot({...snapshot,thread:id,threads:[{...thread,state:'pending'}],messages:[message]})).toThrow();
 });
 it('allows inaccessible thread echo only with no messages',()=>expect(parseConnectSnapshot({...snapshot,thread:id}).messages).toEqual([]));
 it('rejects duplicate IDs, unbounded lists and invalid unread counts',()=>{
  expect(()=>parseConnectSnapshot({...snapshot,threads:[thread,thread]})).toThrow();
  expect(()=>parseConnectSnapshot({...snapshot,threads:Array(121).fill(thread)})).toThrow();
  expect(()=>parseConnectSnapshot({...snapshot,threads:[{...thread,unread:-1}]})).toThrow();
 });
 it('rejects malformed time and message content',()=>{
  expect(()=>parseConnectSnapshot({...snapshot,threads:[{...thread,scheduledAt:'invalid'}]})).toThrow();
  expect(()=>parseConnectSnapshot({...snapshot,thread:id,threads:[thread],messages:[{...message,text:'x'.repeat(2001)}]})).toThrow();
 });
});
