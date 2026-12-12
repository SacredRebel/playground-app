// B-10 real disposable Auth and canonical contribution acceptance. No hosted access.
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {createPrivateProjectService} from '../src/lib/playground/private-project-service.mjs';
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','disposable only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY);
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const client=()=>createClient(url,process.env.ANON_KEY,opts),service=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const users=[],mid='b10-'+crypto.randomUUID(),stagedMid=mid+'-staged';
async function user(role){
 const email='b10-'+crypto.randomUUID()+'@example.com';
 const u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);
 const c=client(),l=ok(await service.auth.admin.generateLink({type:'magiclink',email}));
 const session=ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 if(role)ok(await service.from('roles').insert({user_id:u.id,role}));
 return {c,id:u.id,session};
}
const pid=crypto.randomUUID(),tid=crypto.randomUUID(),tid2=crypto.randomUUID(),lid=crypto.randomUUID();
const project={p_id:pid,p_expected:-1,p_title:'Private project',p_description:'Disposable fixture',p_archive:false};
const task={p_project:pid,p_id:tid,p_expected:-1,p_title:'Mission task',p_description:'Fixture',p_archive:false};
const log={p_project:pid,p_task:tid,p_id:lid,p_body:'Private work log'};
const progress=(c,p=pid)=>c.rpc('project_progress_v1',{p_project:p});
const tables=['project_records_v1','project_tasks_v1','project_task_links_v1','project_logs_v1'];
try{
 const a=await user(),b=await user(),steward=await user('steward'),admin=await user('admin'),guest=client();
 const save=(c,p=project)=>c.rpc('save_project_v1',p);
 const saveTask=(c,p=task)=>c.rpc('save_project_task_v1',p);
 const link=(c,i,t=tid)=>c.rpc('link_project_task_v1',{p_project:pid,p_task:t,p_instance:i});
 const addLog=(c,p=log)=>c.rpc('append_project_log_v1',p);
 for (const blank of ['   ', '\t\n', ' \r\n\t ']) {
  assert.equal((await save(a.c,{...project,p_title:blank})).error?.message,'Invalid project request');
 }
 const first=ok(await save(a.c));assert.equal(first.owner_id,a.id);assert.equal(first.revision,0);
 assert.deepEqual(ok(await save(a.c)),first);
 assert.ok((await save(a.c,{...project,p_title:'Different replay'})).error);
 assert.ok((await save(b.c)).error);assert.ok((await save(guest)).error);
 const outcomes=await Promise.all([save(a.c,{...project,p_expected:0,p_title:'A'}),save(a.c,{...project,p_expected:0,p_title:'B'})]);
 assert.equal(outcomes.filter(r=>r.error===null).length,1);
 const winner=outcomes.find(r=>r.error===null).data;assert.equal(winner.revision,1);
 const t=ok(await saveTask(a.c));assert.equal(t.project_id,pid);assert.deepEqual(ok(await saveTask(a.c)),t);
 ok(await saveTask(a.c,{...task,p_id:tid2,p_title:'Second task'}));
 assert.ok((await saveTask(b.c)).error);
 const invalid=await saveTask(a.c,{...task,p_id:crypto.randomUUID(),p_title:' '.repeat(3)});assert.ok(invalid.error);
 for (const blank of ['\t\n', ' \r\n\t ']) {
  assert.equal((await saveTask(a.c,{...task,p_id:crypto.randomUUID(),p_title:blank})).error?.message,'Invalid task request');
  assert.equal((await addLog(a.c,{...log,p_body:blank})).error?.message,'Invalid log request');
 }
 // Bound the stored value, not its trimmed length. Preserve exact valid content/replay.
 const padded={...log,p_id:crypto.randomUUID(),p_body:'x'+' '.repeat(3999)};
 const paddedRow=ok(await addLog(a.c,padded));
 assert.equal(paddedRow.body,padded.p_body);
 assert.deepEqual(ok(await addLog(a.c,padded)),paddedRow);
 const unicode={...log,p_id:crypto.randomUUID(),p_body:'🌱'.repeat(4000)};
 assert.equal(ok(await addLog(a.c,unicode)).body,unicode.p_body);
 for(const body of ['x'+' '.repeat(4000),' '.repeat(4000)+'x','🌱'.repeat(4001),'\t\n']){
  const id=crypto.randomUUID();
  assert.equal((await addLog(a.c,{...log,p_id:id,p_body:body})).error?.message,'Invalid log request');
  assert.equal((await service.from('project_logs_v1').insert({id,project_id:pid,task_id:tid,body})).error?.code,'23514');
  assert.deepEqual(ok(await service.from('project_logs_v1').select('id').eq('id',id)),[]);
 }
 const logged=ok(await addLog(a.c));assert.deepEqual(ok(await addLog(a.c)),logged);
 assert.ok((await addLog(a.c,{...log,p_body:'Conflicting replay'})).error);
 assert.ok((await addLog(b.c)).error);
 assert.deepEqual(ok(await progress(a.c)),{taskCount:2,linkedCount:0,verifiedCount:0,verifiedXp:0});
 for(const u of [b,steward,admin]){
  for(const table of tables)assert.deepEqual(ok(await u.c.from(table).select('*')),[]);
  assert.equal(ok(await progress(u.c)),null);
 }
 for(const table of tables)assert.ok((await guest.from(table).select('*')).error);
 const draft=ok(await service.from('missions').select('*').eq('id','energy-04').eq('version',1).single());
 ok(await service.from('missions').insert({...draft,id:mid,status:'published',capacity:2,ends_at:'2099-01-01'}));
 const ref={id:mid,version:1};
 const i=ok(await a.c.rpc('accept_mission',{p_ref:ref,p_key:'b10-accept-a'})).instanceId;
 const j=ok(await b.c.rpc('accept_mission',{p_ref:ref,p_key:'b10-accept-b'})).instanceId;
 assert.ok((await link(a.c,j)).error);assert.ok((await link(b.c,i)).error);
 const linked=await Promise.all([link(a.c,i),link(a.c,i)]);linked.forEach(ok);assert.deepEqual(linked[0].data,linked[1].data);
 assert.equal((await link(a.c,i,tid2)).error?.message,'Mission instance already associated');
 assert.ok((await link(a.c,j)).error);
 ok(await service.from('missions').insert({...draft,id:stagedMid,status:'published',capacity:1,ends_at:'2099-01-01'}));
 const staged=ok(await a.c.rpc('accept_mission',{p_ref:{id:stagedMid,version:1},p_key:'b10-accept-staged'})).instanceId;
 ok(await a.c.rpc('stage_text',{p_instance:staged,p_revision:0,p_text:'Disposable pre-association evidence for B-10.'}));
 assert.equal((await link(a.c,staged,tid2)).error?.message,'Only an unstaged accepted mission can be associated');
 assert.deepEqual(ok(await progress(a.c)),{taskCount:2,linkedCount:1,verifiedCount:0,verifiedXp:0});
 // Real, nonempty mutations against existing rows; an empty PATCH may be a PostgREST no-op.
 const attempts=[
  {table:'project_records_v1',key:'id',id:pid,patch:{title:'Unauthorized direct edit'},insert:{id:crypto.randomUUID(),owner_id:a.id,title:'Unauthorized direct create'}},
  {table:'project_tasks_v1',key:'id',id:tid,patch:{title:'Unauthorized direct edit'},insert:{id:crypto.randomUUID(),project_id:pid,title:'Unauthorized direct create'}},
  {table:'project_task_links_v1',key:'task_id',id:tid,patch:{instance_id:j},insert:{task_id:tid2,instance_id:j}},
  {table:'project_logs_v1',key:'id',id:lid,patch:{body:'Unauthorized direct edit'},insert:{id:crypto.randomUUID(),project_id:pid,task_id:tid,body:'Unauthorized direct create'}}
 ];
 for(const {table,key,id,patch,insert} of attempts){
  const before=ok(await a.c.from(table).select('*').eq(key,id).single());
  for(const c of [a.c,b.c,steward.c,admin.c,guest]){
   for(const result of [await c.from(table).insert(insert),await c.from(table).update(patch).eq(key,id),await c.from(table).delete().eq(key,id)])
    assert.equal(result.error?.code,'42501',table+' direct write must be denied by privilege');
  }
  assert.deepEqual(ok(await a.c.from(table).select('*').eq(key,id).single()),before);
 }

 const ev=ok(await a.c.rpc('stage_text',{p_instance:i,p_revision:0,p_text:'Disposable private B-10 contribution '+crypto.randomUUID()}));
 const submit={p_instance:i,p_revision:0,p_evidence:[ev],p_key:'b10-submit'};
 ok(await a.c.rpc('submit_evidence',submit));
 assert.ok((await a.c.rpc('review_contribution',{p_instance:i,p_revision:1,p_decision:'verified',p_reason:'Self review'})).error);
 ok(await admin.c.rpc('assign_review',{p_instance:i,p_reviewer:steward.id}));
 assert.equal(ok(await steward.c.from('project_logs_v1').select('*')).length,0);
 assert.equal(ok(await steward.c.from('project_records_v1').select('*')).length,0);
 assert.equal(ok(await steward.c.from('evidence_text').select('id').eq('instance_id',i)).length,1);
 const review={p_instance:i,p_revision:1,p_decision:'verified',p_reason:'Independent disposable B-10 review'};
 (await Promise.all([steward.c.rpc('review_contribution',review),steward.c.rpc('review_contribution',review)])).forEach(ok);
 assert.deepEqual(ok(await progress(a.c)),{taskCount:2,linkedCount:1,verifiedCount:1,verifiedXp:draft.xp});
 assert.equal(ok(await a.c.rpc('get_progress')).verifiedXp,draft.xp);
 assert.equal(ok(await a.c.from('verified_contributions').select('instance_id')).length,1);
 assert.ok((await link(a.c,i,tid2)).error);
 const archived=ok(await save(a.c,{...project,p_expected:1,p_archive:true}));assert.ok(archived.archived_at);
 assert.ok((await saveTask(a.c,{...task,p_id:crypto.randomUUID()})).error);
 assert.ok((await addLog(a.c,{...log,p_id:crypto.randomUUID()})).error);
 assert.deepEqual(ok(await addLog(a.c)),logged);
 assert.equal(ok(await progress(a.c)).verifiedCount,1);
 // V13: exercise the exact typed read transport against real disposable Auth/RLS,
 // including archived records, exclusive cursor and indistinguishable foreign/missing reads.
 const readApi=u=>createPrivateProjectService({
  expectedSession:{userId:u.id,token:u.session.access_token},
  session:async()=>{const s=ok(await u.c.auth.getSession()).session;return s?{userId:s.user.id,token:s.access_token}:null},
  request:async req=>{
   assert.equal(req.method,'GET','V13 recovery checks must not write');
   const response=await fetch(url+'/rest/v1/'+req.path,{method:req.method,headers:{apikey:process.env.ANON_KEY,Authorization:'Bearer '+req.token,Accept:'application/json'},redirect:'error'});
   const data=await response.json();
   return response.ok?{ok:true,data}:{ok:false,status:response.status,code:data.code,message:data.message};
  }
 });
 const api=readApi(a);
 assert.deepEqual(await api.getProject(pid),{kind:'success',data:archived});
 const taskPage=await api.listTasks(pid);assert.equal(taskPage.kind,'success');
 const sorted=[tid,tid2].sort();assert.deepEqual(taskPage.data.map(x=>x.id),sorted);
 const nextPage=await api.listTasks(pid,sorted[0]);assert.equal(nextPage.kind,'success');assert.deepEqual(nextPage.data.map(x=>x.id),[sorted[1]]);
 assert.deepEqual(await api.listTasks(pid,sorted[1]),{kind:'empty'});
 const logs=await api.listLogs(pid);assert.equal(logs.kind,'success');assert.equal(logs.data.find(x=>x.id===lid).body,log.p_body);
 assert.equal(logs.data.length,3);
 const ownLink=await api.getTaskLink(tid);assert.equal(ownLink.kind,'success');assert.equal(ownLink.data.instance_id,i);
 assert.deepEqual(await api.getTaskLink(tid2),{kind:'empty'});
 for(const u of [b,steward,admin]){
  const foreign=readApi(u);
  assert.deepEqual(await foreign.getProject(pid),{kind:'empty'});
  assert.deepEqual(await foreign.listTasks(pid),{kind:'empty'});
  assert.deepEqual(await foreign.listLogs(pid),{kind:'empty'});
  assert.deepEqual(await foreign.getTaskLink(tid),{kind:'empty'});
 }
 console.log('PASS V13 typed read transport: archived recovery, cursor, private log, immutable link, foreign RLS');
 const reload=client();ok(await reload.auth.setSession({access_token:a.session.access_token,refresh_token:a.session.refresh_token}));
 assert.equal(ok(await reload.from('project_records_v1').select('id').single()).id,pid);
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.session.access_token}}});
 ok(await a.c.auth.signOut({scope:'global'}));
 assert.equal((await api.getProject(pid)).kind,'permission-denied','stale typed service denied after logout');
 assert.deepEqual(ok(await stale.from('project_records_v1').select('*')),[]);assert.equal(ok(await progress(stale)),null);
 assert.ok((await save(stale,{...project,p_expected:2})).error);
 const l=ok(await service.auth.admin.generateLink({type:'magiclink',email:a.session.user.email}));
 ok(await a.c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token}));
 assert.equal(ok(await progress(a.c)).verifiedXp,draft.xp);
 ok(await a.c.rpc('delete_my_account'));
 assert.deepEqual(ok(await service.from('project_records_v1').select('id').eq('id',pid)),[]);
 assert.deepEqual(ok(await service.from('project_tasks_v1').select('id').eq('project_id',pid)),[]);
 assert.deepEqual(ok(await service.from('project_logs_v1').select('id').eq('project_id',pid)),[]);
 assert.deepEqual(ok(await service.from('project_task_links_v1').select('task_id').eq('task_id',tid)),[]);
 console.log('PASS B-10 private project/task/log persistence, conflict/replay, immutable mission attribution, independent review, exact-once XP, isolation and deletion');
}finally{
 for(const id of users)await service.auth.admin.deleteUser(id);
 await service.from('missions').delete().in('id',[mid,stagedMid]);
}
