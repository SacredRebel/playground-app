// B-10 real baseline acceptance; never connects to hosted Supabase.
import assert from 'node:assert/strict';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
const [mode,path,...extra]=process.argv.slice(2);
assert.ok(['seed','verify'].includes(mode)&&typeof path==='string'&&path.startsWith('/tmp/')&&!extra.length,'seed|verify /tmp/state.json');
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321','disposable only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY);
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const installed=()=>execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',"select count(*) from supabase_migrations.schema_migrations where version='20261206173232'"],{encoding:'utf8'}).trim();
async function login(email){
 const c=createClient(url,process.env.ANON_KEY,opts),l=ok(await service.auth.admin.generateLink({type:'magiclink',email}));
 const session=ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 return {c,id:session.user.id};
}
async function cleanup(s){
 for(const u of s.users)await service.auth.admin.deleteUser(u.id);
 if(s.missions.length)ok(await service.from('missions').delete().in('id',s.missions));
}
const instanceCols='id,mission_id,version,participant,state,revision,reviewer,updated_at';
const verifiedCols='instance_id,participant,mission_id,version,reviewer,evidence_digest,xp_award,verified_at';
const totals=p=>({verifiedXp:p.verifiedXp,completedCount:p.completedCount,activeCount:p.activeCount,skills:p.skills});
if(mode==='seed'){
 assert.equal(installed(),'0','legacy seed requires pre-B-10 schema');
 const s={schemaVersion:1,users:[],missions:[]};
 try{
  for(const role of ['participant','steward','admin']){
   const email='b10-upgrade-'+crypto.randomUUID()+'@example.com';
   const u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;
   s.users.push({email,id:u.id});
   if(role!=='participant')ok(await service.from('roles').insert({user_id:u.id,role}));
  }
  const [a,steward,admin]=await Promise.all(s.users.map(u=>login(u.email)));
  const draft=ok(await service.from('missions').select('*').eq('id','energy-04').eq('version',1).single());
  for(let n=0;n<2;n++){
   const id='b10-upgrade-'+crypto.randomUUID();s.missions.push(id);
   ok(await service.from('missions').insert({...draft,id,status:'published',capacity:2,ends_at:'2099-01-01'}));
  }
  const [accepted,verified]=await Promise.all(s.missions.map((id,n)=>a.c.rpc('accept_mission',{p_ref:{id,version:1},p_key:'legacy-'+n})));
  s.accepted=ok(accepted).instanceId;s.verified=ok(verified).instanceId;
  const e=ok(await a.c.rpc('stage_text',{p_instance:s.verified,p_revision:0,p_text:'Disposable legacy B-10 evidence '+crypto.randomUUID()}));
  ok(await a.c.rpc('submit_evidence',{p_instance:s.verified,p_revision:0,p_evidence:[e],p_key:'legacy-submit'}));
  ok(await admin.c.rpc('assign_review',{p_instance:s.verified,p_reviewer:steward.id}));
  ok(await steward.c.rpc('review_contribution',{p_instance:s.verified,p_revision:1,p_decision:'verified',p_reason:'Independent pre-B-10 fixture'}));
  s.instances=ok(await a.c.from('mission_instances').select(instanceCols).order('id'));
  s.contribution=ok(await a.c.from('verified_contributions').select(verifiedCols).single());
  s.progress=totals(ok(await a.c.rpc('get_progress')));
  assert.equal(s.instances.length,2);assert.equal(s.progress.verifiedXp,draft.xp);assert.equal(s.progress.completedCount,1);
  await writeFile(path,JSON.stringify(s),{mode:0o600,flag:'wx'});
  console.log('PASS B-10 baseline seed: accepted and independently verified mission instances');
 }catch(e){await cleanup(s);throw e}
}else{
 assert.equal(installed(),'1','legacy verification requires pinned B-10');
 const s=JSON.parse(await readFile(path,'utf8'));
 assert.equal(s.schemaVersion,1);assert.equal(s.users.length,3);assert.equal(s.missions.length,2);
 for(const u of s.users){
  assert.match(u.email,/^b10-upgrade-[0-9a-f-]{36}@example[.]com$/);assert.match(u.id,/^[0-9a-f-]{36}$/);
  assert.equal(ok(await service.auth.admin.getUserById(u.id)).user.email,u.email);
 }
 for(const id of s.missions)assert.match(id,/^b10-upgrade-[0-9a-f-]{36}$/);
 try{
  const a=await login(s.users[0].email);
  assert.deepEqual(ok(await a.c.from('mission_instances').select(instanceCols).order('id')),s.instances);
  assert.deepEqual(ok(await a.c.from('verified_contributions').select(verifiedCols).single()),s.contribution);
  assert.deepEqual(totals(ok(await a.c.rpc('get_progress'))),s.progress);
  assert.deepEqual(ok(await a.c.from('project_records_v1').select('id')),[],'no automatic import');
  const p=crypto.randomUUID(),t=crypto.randomUUID();
  ok(await a.c.rpc('save_project_v1',{p_id:p,p_expected:-1,p_title:'Legacy migration fixture',p_description:'',p_archive:false}));
  ok(await a.c.rpc('save_project_task_v1',{p_project:p,p_id:t,p_expected:-1,p_title:'Existing accepted mission',p_description:'',p_archive:false}));
  assert.ok((await a.c.rpc('link_project_task_v1',{p_project:p,p_task:t,p_instance:s.verified})).error,'no retrospective verified attribution');
  ok(await a.c.rpc('link_project_task_v1',{p_project:p,p_task:t,p_instance:s.accepted}));
  assert.deepEqual(ok(await a.c.rpc('project_progress_v1',{p_project:p})),{taskCount:1,linkedCount:1,verifiedCount:0,verifiedXp:0});
  assert.deepEqual(totals(ok(await a.c.rpc('get_progress'))),s.progress,'no duplicated XP');
  console.log('PASS B-10 baseline upgrade: legacy missions, review and XP unchanged; retrospective attribution denied');
 }finally{await cleanup(s);await unlink(path)}
}
