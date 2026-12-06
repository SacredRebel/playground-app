import assert from 'node:assert/strict';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
const [mode,path,...extra]=process.argv.slice(2);
assert.ok(['seed','verify'].includes(mode)&&typeof path==='string'&&/^\/tmp\/[a-z0-9-]+[.]json$/.test(path)&&!extra.length);
assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY);
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const client=()=>createClient(process.env.API_URL,process.env.ANON_KEY,opts);
const service=createClient(process.env.API_URL,process.env.SERVICE_ROLE_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const sql=q=>execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',q],{encoding:'utf8'}).trim();
async function login(u){
 const c=client(),l=ok(await service.auth.admin.generateLink({type:'magiclink',email:u.email}));
 assert.equal(ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session.user.id,u.id);
 return c;
}
async function account(s,prefix){
 const email=prefix+'-'+crypto.randomUUID()+'@example.com';
 const u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;
 const info={id:u.id,email};s.users.push(info);return info;
}
async function validate(s,prefix){
 assert.equal(s.v,1);assert.equal(s.users.length,2);
 for(const u of s.users){
  assert.match(u.id,/^[0-9a-f-]{36}$/);assert.match(u.email,new RegExp('^'+prefix+'-[0-9a-f-]{36}@example[.]com$'));
  assert.equal(ok(await service.auth.admin.getUserById(u.id)).user.email,u.email);
 }
}

const installed=()=>sql("select to_regprocedure('public.community_events(text)') is not null")==='t';
const memberships=(c,node)=>c.from('community_memberships').select('*').eq('node_id',node);
async function cleanup(s){if(s.node)await service.from('nodes').delete().eq('id',s.node);for(const u of s.users)await service.auth.admin.deleteUser(u.id);}
if(mode==='seed'){
 assert.equal(installed(),false,'pre-B-12 baseline required');
 const s={v:1,users:[],node:'b12-upgrade-'+crypto.randomUUID()};
 try{
  const a=await account(s,'b12-upgrade'),b=await account(s,'b12-upgrade');
  ok(await service.from('nodes').insert({id:s.node,name:'Disposable pre-event community',description:'Local test only',region:'north-america',status:'verified',node_type:'community',public_opt_in:true,consent_confirmed:true,verification_confirmed:true,source_url:'https://example.com'}));
  const [ac,bc]=await Promise.all([login(a),login(b)]);
  ok(await ac.rpc('join_community',{p_node:s.node}));
  s.memberships=ok(await memberships(ac,s.node));assert.equal(s.memberships.length,1);assert.deepEqual(ok(await memberships(bc,s.node)),[]);
  await writeFile(path,JSON.stringify(s),{mode:0o600,flag:'wx'});
  console.log('PASS B-12 baseline seed: existing private membership');
 }catch(e){await cleanup(s);throw e}
}else{
 assert.equal(installed(),true,'B-12 migration required');
 const s=JSON.parse(await readFile(path,'utf8'));await validate(s,'b12-upgrade');assert.match(s.node,/^b12-upgrade-[0-9a-f-]{36}$/);
 try{
  const [a,b]=await Promise.all(s.users.map(login)),guest=client(),rpc=c=>c.rpc('community_events',{p_node:s.node});
  assert.deepEqual(ok(await memberships(a,s.node)),s.memberships);assert.deepEqual(ok(await memberships(b,s.node)),[]);
  for(const c of [a,b,guest])assert.deepEqual(ok(await rpc(c)),[],'no event automatically published by migration');
  const id=crypto.randomUUID(),now=Date.now();
  ok(await service.from('community_events_v1').insert({id,node_id:s.node,title:'Disposable member event',summary:'Fixture only',status:'published',public_copy_approved:true,audience:'members',format:'online',starts_at:new Date(now+3600000).toISOString(),ends_at:new Date(now+7200000).toISOString()}));
  assert.deepEqual(ok(await rpc(a)).map(x=>x.id),[id]);assert.deepEqual(ok(await rpc(b)),[]);assert.deepEqual(ok(await rpc(guest)),[]);
  ok(await a.rpc('leave_community',{p_node:s.node}));assert.deepEqual(ok(await rpc(a)),[]);
  console.log('PASS B-12 baseline upgrade: preserved membership, no automatic events, restricted visibility and withdrawal');
 }finally{await cleanup(s);await unlink(path)}
}
