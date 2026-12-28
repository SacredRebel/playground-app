// L86-07 combined A/B/X disposable API acceptance. No switch changes or hosted operations.
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {newGame,parseSave,parseResume} from '../src/lib/playground/game-save.ts';
import {applyPracticeCompletion} from '../src/lib/playground/lemuria-practice.mjs';
const url=process.env.API_URL;
assert.equal(process.env.L86_DISPOSABLE,'1','explicit disposable fixture authorization required');
assert.equal(url,'http://127.0.0.1:54321','local stack only');
assert.ok(process.env.ANON_KEY && process.env.SERVICE_ROLE_KEY,'local fixture keys required');
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const guest=()=>createClient(url,process.env.ANON_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const deny=r=>assert.ok(r.error,'expected refusal');
const uuid=()=>crypto.randomUUID(),users=[],pause=ms=>new Promise(r=>setTimeout(r,ms));
async function login(u) {
  const c=guest();ok(await c.auth.signInWithPassword({email:u.email,password:u.password}));
  return c;
}
async function account() {
  const email=uuid()+'@example.com',password=uuid();
  const u=ok(await service.auth.admin.createUser({email,password,email_confirm:true})).user;
  users.push(u.id);
  const me={id:u.id,email,password,device:uuid(),conn:null};
  me.c=await login(me);return me;
}
async function live(u,action,data={}) {
  const res=await u.c.rpc('lemuria_live_v1',{p_action:action,p_data:{...(u.conn?{conn:u.conn}:{}),...data}});
  if(!res.error && ['create','enter'].includes(action))u.conn=res.data.conn;
  return res;
}
async function travel(u,x,z) {
  await pause(750);
  return ok(await live(u,'sync',{place:'earth',x,y:0,z,yaw:0,speed:0,travel:true}));
}
const saveArgs=(u,save,write)=>({p_owner:u.id,p_slot:'auto',p_write:write,p_expected:-1,p_save:save,p_device:u.device});
async function resume(u){const data=ok(await u.c.rpc('lemuria_resume_v1'));const parsed=parseResume(data,u.id);assert.ok(parsed);return parsed}
async function zero(u){
  assert.equal(ok(await u.c.rpc('get_progress',{})).verifiedXp,0);
  assert.deepEqual(ok(await u.c.from('verified_contributions').select('instance_id')),[]);
}
try {
  const a=await account(),b=await account(),x=await account();
  assert.notEqual(a.id,b.id);
  deny(await guest().rpc('lemuria_resume_v1'));
  for(const u of [a,b]){ok(await u.c.rpc('join_community',{p_node:'lemuria'}));assert.equal((await resume(u)).member,true);await zero(u)}
  const w=ok(await live(a,'create',{kind:'invited',title:'L86 disposable cooperation'}));
  assert.ok(w.world && w.shared.code && a.conn);
  const joined=ok(await live(b,'enter',{code:w.shared.code}));assert.equal(joined.world,w.world);assert.ok(b.conn);
  deny(await live(x,'enter',{world:w.world}));deny(await live(x,'step',{activity:'water',step:'mulch'}));
  await travel(a,14,-21);const seen=await travel(b,16,-21);
  assert.ok(seen.peers.some(p=>p.id===w.id));
  const peerText=JSON.stringify(seen.peers);for(const u of [a,b,x]){assert.ok(!peerText.includes(u.id));assert.ok(!peerText.includes(u.email))}
  deny(await live(a,'step',{activity:'water',step:'mulch'}));
  for(const [u,step,x,z] of [[a,'mulch',-980,1202],[b,'swale',-968,1214],[a,'gravel',-980,1226],[b,'leak',-992,1214]]){
    await travel(u,x,z);const shared=ok(await live(u,'step',{activity:'water',step}));assert.ok(!shared.done.includes('water'));
  }
  await travel(a,-971,1205);await travel(b,-971,1205);
  const finished=ok(await live(a,'step',{activity:'water',step:'gauge'}));assert.ok(finished.done.includes('water'));
  const retry=ok(await live(a,'step',{activity:'water',step:'gauge'}));
  assert.equal(retry.keepsakes.filter(k=>k==='water').length,1);
  for(const u of [a,b]){
    const state=ok(await live(u,'sync',{place:'earth',x:-971,y:0,z:1205,yaw:0,speed:0,full:true})).shared;
    assert.equal(state.keepsakes.filter(k=>k==='water').length,1);
    const base=newGame(u===a?'black-mountain':'village');
    const save=parseSave(applyPracticeCompletion(base,state,'water'));assert.ok(save);
    assert.equal(save.progress.activities['coop-water'].round,1);
    const args=saveArgs(u,save,uuid());
    const first=ok(await u.c.rpc('lemuria_save_game_v1',args));assert.equal(first.status,'saved');assert.equal(first.current.revision,0);
    const repeated=ok(await u.c.rpc('lemuria_save_game_v1',args));assert.equal(repeated.replayed,true);assert.equal(repeated.current.revision,0);
    deny(await u.c.rpc('lemuria_save_game_v1',{...args,p_save:{...save,xp:500}}));
    await zero(u);
  }
  deny(await b.c.rpc('lemuria_save_game_v1',saveArgs(a,newGame('village'),uuid())));
  assert.deepEqual(ok(await b.c.from('lemuria_game_saves_v1').select('slot').eq('owner_id',a.id)),[]);
  for(const u of [a,b]){
    await pause(100);ok(await live(u,'leave'));ok(await u.c.auth.signOut({scope:'local'}));u.c=await login(u);u.conn=null;
    const saved=(await resume(u)).saves.find(s=>s.slot==='auto');
    assert.equal(saved.save.destination,u===a?'black-mountain':'village');assert.equal(saved.save.progress.activities['coop-water'].round,1);
    await zero(u);
  }
  assert.equal((await resume(x)).saves.length,0);await zero(x);
  console.log('PASS: A/B distinct authenticated accounts, invited cooperation, private saves, replay, outsider refusal and zero verified XP');
}finally{
  for(const id of users.reverse())ok(await service.auth.admin.deleteUser(id));
}
