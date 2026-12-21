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

const installed=()=>sql("select to_regprocedure('public.reviewed_zome_manifest_v1(text,text)') is not null")==='t';
const goal=(c,id)=>c.from('personal_goals').select('*').eq('goal_id',id).single();

 // Confirm durable installation and security before attributing an API miss to cache readiness.
async function awaitConsentApi(c){
 assert.equal(sql("select count(*) from supabase_migrations.schema_migrations where version='20261206205511'"),'1','B-13 migration history missing');
 assert.equal(sql("select to_regclass('public.zome_account_consents_v1') is not null"),'t','B-13 consent table missing');
 assert.equal(sql("select relrowsecurity from pg_class where oid='public.zome_account_consents_v1'::regclass"),'t','Consent RLS disabled');
 assert.equal(sql("select has_schema_privilege('authenticated','public','USAGE') and has_table_privilege('authenticated','public.zome_account_consents_v1','SELECT') and not has_table_privilege('anon','public.zome_account_consents_v1','SELECT')"),'t','Consent API grants mismatch');
 const read=()=>c.from('zome_account_consents_v1').select('user_id').limit(1);
 let result=await read();
 if(result.error?.code==='PGRST205'){
  console.log('B-13 SQL installation and grants verified; REST cache missing table, requesting disposable schema reload');
  sql("notify pgrst, 'reload schema'");
  const deadline=Date.now()+15000;
  while(result.error?.code==='PGRST205'&&Date.now()<deadline){
   await new Promise(resolve=>setTimeout(resolve,250));
   result=await read();
  }
 }
 assert.deepEqual(ok(result),[],'Legacy account must have no consent after upgrade');
 console.log('PASS B-13 installed table, RLS, grants and authenticated REST readiness');
}

async function cleanup(s){
 for(const u of s.users)await service.auth.admin.deleteUser(u.id);
 if(installed()&&s.zome){await service.from('zome_registry_v1').delete().eq('id',s.zome);await service.from('zome_permission_policy_v1').delete().eq('permission',s.permission);}
}
if(mode==='seed'){
 assert.equal(installed(),false,'pre-B-13 baseline required');
 const suffix=crypto.randomUUID().slice(0,12),s={v:1,users:[],goal:crypto.randomUUID(),zome:'b13-upgrade-'+suffix,permission:'fixture.read-'+suffix};
 try{
  const a=await account(s,'b13-upgrade'),b=await account(s,'b13-upgrade');
  const [ac,bc]=await Promise.all([login(a),login(b)]);
  ok(await ac.from('personal_goals').insert({user_id:a.id,goal_id:s.goal,title:'Private baseline goal',status:'active'}));
  s.goalRow=ok(await goal(ac,s.goal));
  assert.deepEqual(ok(await bc.from('personal_goals').select('*').eq('goal_id',s.goal)),[]);
  await writeFile(path,JSON.stringify(s),{mode:0o600,flag:'wx'});
  console.log('PASS B-13 baseline seed: existing private goal');
 }catch(e){await cleanup(s);throw e}
}else{
 assert.equal(installed(),true,'B-13 migration required');
 const s=JSON.parse(await readFile(path,'utf8'));await validate(s,'b13-upgrade');assert.match(s.goal,/^[0-9a-f-]{36}$/);assert.match(s.zome,/^b13-upgrade-[0-9a-f-]{12}$/);assert.match(s.permission,/^fixture[.]read-[0-9a-f-]{12}$/);
 try{
  const [a,b]=await Promise.all(s.users.map(login)),key={p_id:s.zome,p_version:'1.0.0'},digest='a'.repeat(64);
  await awaitConsentApi(a);
  const check=c=>c.rpc('check_zome_consent_v1',{...key,p_permission:s.permission});
  assert.deepEqual(ok(await goal(a,s.goal)),s.goalRow);assert.deepEqual(ok(await b.from('personal_goals').select('*').eq('goal_id',s.goal)),[]);
  for(const c of [a,b]){assert.deepEqual(ok(await c.from('zome_account_consents_v1').select('*')),[]);assert.equal(ok(await check(c)),false);}
  ok(await service.from('zome_permission_policy_v1').insert({permission:s.permission,enabled:true}));
  ok(await service.from('zome_registry_v1').insert({id:s.zome,version:'1.0.0',title:'Disposable reviewed Zome',bundle_sha256:digest,permissions:[s.permission],status:'approved'}));
  const reviewed=ok(await a.rpc('reviewed_zome_manifest_v1',key));
  assert.equal(ok(await check(a)),false,'reviewed registry does not grant preexisting accounts consent');
  const consent=ok(await a.rpc('set_zome_consent_v1',{...key,p_registry_revision:reviewed.revision,p_digest:digest,p_selected:[s.permission],p_expected:-1,p_consent:true}));
  assert.equal(ok(await check(a)),true);assert.equal(ok(await check(b)),false);
  ok(await a.rpc('revoke_zome_consent_v1',{...key,p_expected:consent.revision}));assert.equal(ok(await check(a)),false);
  assert.deepEqual(ok(await goal(a,s.goal)),s.goalRow,'consent changes cannot alter private goal');
  console.log('PASS B-13 baseline upgrade: preserved private state, no automatic grant, explicit consent and revoke');
 }finally{await cleanup(s);await unlink(path)}
}
