// Real disposable Auth baseline upgrade. Run seed before and verify after reviewed B-11 forward SQL.
import assert from 'node:assert/strict';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
const [mode,path,...extra]=process.argv.slice(2);
assert.ok(['seed','verify'].includes(mode)&&typeof path==='string'&&/^\/tmp\/[a-z0-9-]+[.]json$/.test(path)&&!extra.length);
assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY);
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const service=createClient(process.env.API_URL,process.env.SERVICE_ROLE_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const sql=q=>execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',q],{encoding:'utf8'}).trim();
const uuid=x=>{assert.match(x,/^[0-9a-f-]{36}$/);return x};
const roomName=x=>{assert.match(x,/^b11-upgrade:[0-9a-f-]{36}$/);return x};
const isOld=()=>sql("select position('coalesce(request_id,gen_random_uuid())' in pg_get_functiondef('playground_private.social_world_action(text,text,jsonb)'::regprocedure))>0")==='t';
const wait=()=>new Promise(r=>setTimeout(r,300));
async function login(u){
 const c=createClient(process.env.API_URL,process.env.ANON_KEY,opts);
 const l=ok(await service.auth.admin.generateLink({type:'magiclink',email:u.email}));
 const session=ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 assert.equal(session.user.id,u.id);
 return c;
}
const call=(c,room,action,data={})=>c.rpc('playground_world_action',{p_room:room,p_action:action,p_data:data});
async function cleanup(s){for(const u of s.users)await service.auth.admin.deleteUser(u.id);}
function snapshot(s){
 const message=uuid(s.message),room=roomName(s.room);
 return {
  message:sql("select coalesce(jsonb_agg(to_jsonb(m) order by m.id),'[]') from playground_private.social_room_messages m where id='"+message+"'"),
  receipts:sql("select coalesce(jsonb_agg(to_jsonb(r) order by r.recipient),'[]') from playground_private.social_room_receipts r where message='"+message+"'"),
  members:sql("select coalesce(jsonb_agg(jsonb_build_object('user_id',user_id,'alias',alias,'active',active) order by user_id),'[]') from playground_private.world_room_members where room='"+room+"'")
 };
}
if(mode==='seed'){
 assert.equal(isOld(),true,'old social schema required');
 const s={v:1,users:[],room:'b11-upgrade:'+crypto.randomUUID(),message:crypto.randomUUID()};
 try{
  for(let i=0;i<2;i++){
   const email='b11-upgrade-'+crypto.randomUUID()+'@example.com';
   const u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;s.users.push({id:uuid(u.id),email});
   sql("insert into playground_private.world_room_members(room,user_id,alias) values ('"+roomName(s.room)+"','"+u.id+"','Legacy "+i+"')");
  }
  const [a,b]=await Promise.all(s.users.map(login));
  ok(await call(a,s.room,'poll',{x:0,z:0}));ok(await call(b,s.room,'poll',{x:0,z:0}));
  await wait();
  ok(await call(a,s.room,'chat',{id:s.message,text:'Legacy B-11 fixture',scope:'room'}));
  await wait();
  const view=ok(await call(b,s.room,'poll',{x:0,z:0}));
  assert.equal(view.lines.filter(x=>x.messageId===s.message).length,1);
  s.snapshot=snapshot(s);assert.equal(JSON.parse(s.snapshot.message).length,1);assert.equal(JSON.parse(s.snapshot.receipts).length,2);assert.equal(JSON.parse(s.snapshot.members).length,2);
  await writeFile(path,JSON.stringify(s),{mode:0o600,flag:'wx'});
  console.log('PASS B-11 baseline seed: real authorized message and two receipts');
 }catch(e){await cleanup(s);throw e}
}else{
 assert.equal(isOld(),false,'hardened social action required');
 assert.equal(sql("select count(*) from pg_constraint where conname in ('social_room_messages_b11_nonblank','social_reports_b11_nonblank') and convalidated"),'2');
 const s=JSON.parse(await readFile(path,'utf8'));assert.equal(s.v,1);assert.equal(s.users.length,2);roomName(s.room);uuid(s.message);
 for(const u of s.users){uuid(u.id);assert.match(u.email,/^b11-upgrade-[0-9a-f-]{36}@example[.]com$/);assert.equal(ok(await service.auth.admin.getUserById(u.id)).user.email,u.email);}
 try{
  assert.deepEqual(snapshot(s),s.snapshot,'existing message, receipts and membership unchanged');
  // Re-login deliberately, then expire only the old heartbeat so each new session can enter.
  sql("update playground_private.social_room_members set seen=clock_timestamp()-interval '20 seconds' where room='"+s.room+"'");
  const [a,b]=await Promise.all(s.users.map(login));
  ok(await call(a,s.room,'poll',{x:0,z:0}));ok(await call(b,s.room,'poll',{x:0,z:0}));
  await wait();
  const payload={id:s.message,text:'Legacy B-11 fixture',scope:'room'};
  const replay=ok(await call(a,s.room,'chat',payload));assert.equal(replay.lines.filter(x=>x.messageId===s.message).length,1);
  await wait();
  assert.ok((await call(a,s.room,'chat',{text:'No ID',scope:'room'})).error);
  assert.equal((await call(b,s.room,'chat',payload)).error?.message,'Message unavailable');
  assert.deepEqual(snapshot(s),s.snapshot,'retry and foreign replay cannot modify legacy records');
  console.log('PASS B-11 forward upgrade: message and receipt preservation, stable replay and foreign denial');
 }finally{await cleanup(s);await unlink(path)}
}
