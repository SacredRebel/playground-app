import {describe,it,expect} from 'vitest';
import {socialSessionScope,runBoundSocialRequest,type SocialSession} from '../src/lib/playground/social-session';
const uid='11111111-1111-1111-1111-111111111111',other='22222222-2222-2222-2222-222222222222';
const sid='33333333-3333-3333-3333-333333333333',newSid='44444444-4444-4444-4444-444444444444';
function session(user=uid,scope=sid,suffix='sig'):SocialSession{
 return {user:{id:user},access_token:'header.'+btoa(JSON.stringify({sub:user,session_id:scope})).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')+'.'+suffix};
}
const signal=()=>new AbortController().signal;
describe('Social request session boundaries',()=>{
 it('uses a stable UI scope through refresh and resets at a new session',()=>{
  expect(socialSessionScope(session())).toBe(socialSessionScope(session(uid,sid,'refresh')));
  expect(socialSessionScope(session())).not.toBe(socialSessionScope(session(uid,newSid)));
  expect(socialSessionScope(session())).not.toBe(socialSessionScope(session(other,sid)));
  expect(socialSessionScope(null)).toBe('guest');
 });
 it('rejects invalid or mismatched claims for local scope isolation',()=>{
  expect(socialSessionScope({user:{id:uid},access_token:'broken'})).toBeNull();
  expect(socialSessionScope({...session(),user:{id:other}})).toBeNull();
  expect(socialSessionScope(session(uid,'bad'))).toBeNull();
 });
 it('sends the originating bearer and signal and returns an unchanged-session result',async()=>{
  const a=session(),s=signal();
  const result=await runBoundSocialRequest(a,async()=>session(),async(token,requestSignal)=>{
   expect(token).toBe(a.access_token);expect(requestSignal).toBe(s);return 'accepted';
  },s);
  expect(result).toBe('accepted');
 });
 it('does not dispatch after a same-account relogin or refresh changed the captured token',async()=>{
  for(const current of [session(uid,newSid),session(uid,sid,'refresh'),session(other)]){
   let calls=0;
   await expect(runBoundSocialRequest(session(),async()=>current,async()=>{calls++;return 'bad';},signal())).rejects.toThrow('Social session changed');
   expect(calls).toBe(0);
  }
 });
 it('rejects a result after logout or account switch',async()=>{
  for(const next of [null,session(other),session(uid,newSid)]){
   let current:SocialSession|null=session();
   await expect(runBoundSocialRequest(current,async()=>current,async()=>{current=next;return 'private data';},signal())).rejects.toThrow('Social session changed');
  }
 });
 it('keeps guest reads anonymous and rejects a mid-request sign in',async()=>{
  const result=await runBoundSocialRequest(null,async()=>null,async(token)=>{expect(token).toBeNull();return 'public';},signal());
  expect(result).toBe('public');
  let current:SocialSession|null=null;
  await expect(runBoundSocialRequest(null,async()=>current,async()=>{current=session();return 'public';},signal())).rejects.toThrow('Social session changed');
 });
 it('does not read or dispatch with an already aborted signal',async()=>{
  const c=new AbortController();c.abort();let reads=0,calls=0;
  await expect(runBoundSocialRequest(session(),async()=>{reads++;return session();},async()=>{calls++;return 1;},c.signal)).rejects.toThrow('cancelled');
  expect(reads).toBe(0);expect(calls).toBe(0);
 });
 it('cancels waiting for a stalled session read without dispatching later',async()=>{
  const c=new AbortController();let release!: (s:SocialSession)=>void;let calls=0;
  const pending=runBoundSocialRequest(session(),()=>new Promise(resolve=>{release=resolve;}),async()=>{calls++;return 1;},c.signal);
  c.abort();await expect(pending).rejects.toThrow('cancelled');
  release(session());await Promise.resolve();expect(calls).toBe(0);
 });
 it('cancels waiting for a stalled request and never accepts a late result',async()=>{
  const c=new AbortController();let release!:(s:string)=>void;let started! :()=>void;
  const start=new Promise<void>(resolve=>{started=resolve;});
  const pending=runBoundSocialRequest(session(),async()=>session(),()=>new Promise(resolve=>{release=resolve;started();}),c.signal);
  await start;c.abort();await expect(pending).rejects.toThrow('cancelled');
  release('late private result');await Promise.resolve();
 });
});
