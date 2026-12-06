// B-14 cross-service release acceptance. Requires all reviewed B-06–B-13 schemas installed.
// No conditional skips, no hosted connection, no real events or package execution.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','disposable stack only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY);
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const client=()=>createClient(url,process.env.ANON_KEY,opts),service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=client();
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const users=[],suffix=crypto.randomUUID().slice(0,12),node='b14-'+suffix,room='b14:'+suffix,zome='b14-'+suffix,permission='fixture.read-'+suffix,version='1.0.0',digest='a'.repeat(64);
const date=new Date().toISOString().slice(0,10),event=crypto.randomUUID(),mission='b14-'+crypto.randomUUID();
let contribution=null;
function sql(query){
 return execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',query],{encoding:'utf8'}).trim();
}
async function account(){
 const email='b14-'+crypto.randomUUID()+'@example.com',u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;
 assert.match(u.id,/^[0-9a-f-]{36}$/);users.push(u.id);
 const c=client(),l=ok(await service.auth.admin.generateLink({type:'magiclink',email}));
 const session=ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 return {c,id:u.id,session,project:crypto.randomUUID(),draft:crypto.randomUUID(),goal:crypto.randomUUID(),task:crypto.randomUUID(),log:crypto.randomUUID()};
}
const ownTables=[['profiles','id'],['higher_selves','user_id'],['personal_goals','user_id'],['personal_practice_checkins','user_id'],['interface_preferences_v1','user_id'],['world_drafts','owner_id'],['community_memberships','user_id'],['project_records_v1','owner_id'],['zome_account_consents_v1','user_id']];
const rpc=(c,name,args={})=>c.rpc(name,args);
const events=c=>rpc(c,'community_events',{p_node:node});
const card=c=>rpc(c,'my_portable_character_card_v1');
const consent=c=>rpc(c,'check_zome_consent_v1',{p_id:zome,p_version:version,p_permission:permission});
const roomCall=(c,action,data={})=>rpc(c,'playground_world_action',{p_room:room,p_action:action,p_data:data});
async function populate(u,label,body){
 const c=u.c;
 // Different saved values, not just different account IDs, expose stale/cross-account reads.
 u.saved={label,body,theme:body==='aarav'?'forest':'ocean',motion:body==='aarav',layout:{version:1,status:'concept_only',name:label+' private world',pieces:[{id:'garden',kind:'garden',x:body==='aarav'?2:-2,z:0,rotation:0,scale:1}]}};
 ok(await c.from('profiles').insert({id:u.id,display_name:label,public_opt_in:false}));
 ok(await c.from('higher_selves').insert({user_id:u.id,name:label,path:'earth',skin:'#b97a57',hair:'#33251d',outfit:'#176b5b',stock_body:body}));
 ok(await c.from('personal_goals').insert({user_id:u.id,goal_id:u.goal,title:'Private '+label,status:'active'}));
 ok(await c.from('personal_practice_checkins').insert({user_id:u.id,practice_date:date,completed:true,minutes:20,reflection:'Private reflection '+u.id}));
 ok(await c.from('interface_preferences_v1').insert({user_id:u.id,active_theme_id:u.saved.theme,reduced_motion:u.saved.motion}));
 ok(await c.from('world_drafts').insert({id:u.draft,owner_id:u.id,layout:u.saved.layout}));
 ok(await rpc(c,'join_community',{p_node:node}));
 ok(await rpc(c,'save_project_v1',{p_id:u.project,p_expected:-1,p_title:label,p_description:'Private disposable project',p_archive:false}));
 ok(await rpc(c,'save_project_task_v1',{p_project:u.project,p_id:u.task,p_expected:-1,p_title:'Private '+label,p_description:'',p_archive:false}));
 ok(await rpc(c,'append_project_log_v1',{p_project:u.project,p_task:u.task,p_id:u.log,p_body:'Private log '+u.id}));
 const r=ok(await rpc(c,'reviewed_zome_manifest_v1',{p_id:zome,p_version:version}));
 assert.equal(r.manifest.bundleSha256,digest);
 ok(await rpc(c,'set_zome_consent_v1',{p_id:zome,p_version:version,p_registry_revision:r.revision,p_digest:digest,p_selected:[permission],p_expected:-1,p_consent:true}));
 sql("insert into playground_private.world_room_members(room,user_id,alias) values ('"+room+"','"+u.id+"','"+label+"')");
 ok(await roomCall(c,'poll',{x:0,z:0}));
}
async function assertPrivate(u,other,expectedXp=0){
 for(const [table,col] of ownTables){
  const own=ok(await u.c.from(table).select(col));
  assert.deepEqual(own,[{[col]:u.id}],table+' owner record');
  assert.deepEqual(ok(await u.c.from(table).select(col).eq(col,other.id)),[],table+' cross-account denial');
 }
 assert.deepEqual(ok(await u.c.from('profiles').select('display_name,public_opt_in').single()),{display_name:u.saved.label,public_opt_in:false});
 assert.deepEqual(ok(await u.c.from('higher_selves').select('stock_body,name').single()),{stock_body:u.saved.body,name:u.saved.label});
 assert.deepEqual(ok(await u.c.from('interface_preferences_v1').select('active_theme_id,reduced_motion').single()),{active_theme_id:u.saved.theme,reduced_motion:u.saved.motion});
 assert.deepEqual(ok(await u.c.from('world_drafts').select('id,layout').single()),{id:u.draft,layout:u.saved.layout});
 assert.deepEqual(ok(await u.c.from('personal_goals').select('goal_id,title,status').single()),{goal_id:u.goal,title:'Private '+u.saved.label,status:'active'});
 assert.deepEqual(ok(await u.c.from('project_tasks_v1').select('id').eq('id',u.task)),[{id:u.task}]);
 assert.deepEqual(ok(await u.c.from('project_logs_v1').select('id,body').eq('id',u.log)),[{id:u.log,body:'Private log '+u.id}]);
 assert.equal(ok(await u.c.from('personal_practice_checkins').select('reflection').single()).reflection,'Private reflection '+u.id);
 assert.deepEqual(ok(await u.c.from('project_tasks_v1').select('id').eq('id',other.task)),[]);
 assert.deepEqual(ok(await u.c.from('project_logs_v1').select('id').eq('id',other.log)),[]);
 const progress=ok(await rpc(u.c,'get_progress'));
 assert.equal(progress.verifiedXp,expectedXp,'only independent contribution review can award XP');
 assert.equal(progress.completedCount,expectedXp===0?0:1);
 const ledger=ok(await rpc(u.c,'community_ledger_v1'));
 assert.deepEqual(ledger.progress,progress,'ledger and canonical progress agree');assert.equal(ledger.items.filter(x=>x.kind==='membership'&&x.nodeId===node).length,1);
 assert.equal(ledger.items.filter(x=>x.kind==='contribution').length,expectedXp===0?0:1);
 assert.equal(ledger.privatePractice,'excluded');
 const serialized=JSON.stringify(ledger);
 for(const account of [u,other])for(const marker of ['Private reflection '+account.id,'Private log '+account.id])assert.ok(!serialized.includes(marker),'private text must never enter ledger projection');
 const project=ok(await rpc(u.c,'project_progress_v1',{p_project:u.project}));assert.equal(project.verifiedXp,expectedXp);assert.equal(project.verifiedCount,expectedXp===0?0:1);
 assert.equal(ok(await rpc(u.c,'project_progress_v1',{p_project:other.project})),null);
 assert.equal(ok(await consent(u.c)),true);assert.equal(ok(await events(u.c))[0].id,event);
}
try{
 const a=await account(),b=await account();
 ok(await service.from('nodes').insert({id:node,name:'Disposable B-14',description:'Test only',region:'north-america',status:'verified',node_type:'community',public_opt_in:true,consent_confirmed:true,verification_confirmed:true,source_url:'https://example.com'}));
 ok(await service.from('community_events_v1').insert({id:event,node_id:node,title:'Disposable member event',status:'published',public_copy_approved:true,audience:'members',format:'online',starts_at:new Date(Date.now()+3600000).toISOString(),ends_at:new Date(Date.now()+7200000).toISOString()}));
 ok(await service.from('zome_permission_policy_v1').insert({permission,enabled:true}));
 ok(await service.from('zome_registry_v1').insert({id:zome,version,title:'Disposable manifest',bundle_sha256:digest,permissions:[permission],status:'approved'}));
 assert.deepEqual(ok(await events(guest)),[]);assert.deepEqual(ok(await events(a.c)),[]);
 await populate(a,'Fixture A','aarav');await populate(b,'Fixture B','ananya');
 await assertPrivate(a,b);await assertPrivate(b,a);
 const aCard=ok(await card(a.c)),bCard=ok(await card(b.c));
 assert.equal(aCard.body,'aarav');assert.equal(bCard.body,'ananya');
 assert.deepEqual(Object.keys(aCard).sort(),['body','colors','items','outfit','v']);
 assert.ok(!JSON.stringify(aCard).includes(a.id));assert.ok(!JSON.stringify(aCard).includes('Fixture A'));
 // One real contribution journey through the canonical mission authority, not a direct XP fixture.
 const steward=await account(),admin=await account();
 ok(await service.from('roles').insert([{user_id:steward.id,role:'steward'},{user_id:admin.id,role:'admin'}]));
 const source=ok(await service.from('missions').select('*').eq('id','energy-04').eq('version',1).single());
 assert.ok(source.xp>0,'fixture mission must award positive XP');
 ok(await service.from('missions').insert({...source,id:mission,status:'published',capacity:1,ends_at:'2099-01-01'}));
 const instance=ok(await rpc(a.c,'accept_mission',{p_ref:{id:mission,version:1},p_key:'b14-accept'})).instanceId;
 const task=crypto.randomUUID();
 ok(await rpc(a.c,'save_project_task_v1',{p_project:a.project,p_id:task,p_expected:-1,p_title:'Verified mission task',p_description:'',p_archive:false}));
 ok(await rpc(a.c,'link_project_task_v1',{p_project:a.project,p_task:task,p_instance:instance}));
 assert.equal(ok(await rpc(a.c,'project_progress_v1',{p_project:a.project})).verifiedXp,0);
 const evidenceMarker='Private B-14 evidence '+crypto.randomUUID();
 const evidence=ok(await rpc(a.c,'stage_text',{p_instance:instance,p_revision:0,p_text:evidenceMarker}));
 ok(await rpc(a.c,'submit_evidence',{p_instance:instance,p_revision:0,p_evidence:[evidence],p_key:'b14-submit'}));
 assert.equal(ok(await rpc(a.c,'get_progress')).verifiedXp,0);
 assert.ok((await rpc(a.c,'review_contribution',{p_instance:instance,p_revision:1,p_decision:'verified',p_reason:'Self-review forbidden'})).error);
 assert.deepEqual(ok(await b.c.from('evidence_text').select('id').eq('instance_id',instance)),[]);
 ok(await rpc(admin.c,'assign_review',{p_instance:instance,p_reviewer:steward.id}));
 assert.equal(ok(await steward.c.from('evidence_text').select('id').eq('instance_id',instance)).length,1,'independent reviewer actually has evidence access');
 const review={p_instance:instance,p_revision:1,p_decision:'verified',p_reason:'Independent disposable B-14 review'};
 (await Promise.all([rpc(steward.c,'review_contribution',review),rpc(steward.c,'review_contribution',review)])).forEach(ok);
 contribution={instance,xp:source.xp};
 assert.equal(ok(await a.c.from('verified_contributions').select('instance_id').eq('instance_id',instance)).length,1);
 await assertPrivate(a,b,contribution.xp);await assertPrivate(b,a);
 for(const u of [a,b])assert.ok(!JSON.stringify(ok(await rpc(u.c,'community_ledger_v1'))).includes(evidenceMarker),'ledger must not expose private evidence text');
 // Actual same-client account switch across all owner projections.
 const switching=client();
 async function switchAccount(u){
  const link=ok(await service.auth.admin.generateLink({type:'magiclink',email:u.session.user.email}));
  const signed=ok(await switching.auth.verifyOtp({type:'email',token_hash:link.properties.hashed_token})).session;
  assert.equal(signed.user.id,u.id);
  return {...u,c:switching,session:signed};
 }
 const switchedA=await switchAccount(a);await assertPrivate(switchedA,b,contribution.xp);assert.deepEqual(ok(await card(switching)),aCard);
 const switchedB=await switchAccount(b);await assertPrivate(switchedB,a);assert.deepEqual(ok(await card(switching)),bCard);
 assert.deepEqual(ok(await switching.from('evidence_text').select('id').eq('instance_id',contribution.instance)),[]);
 // Valid mutations against real A records must never pass under B's current session.
 // This is the same client which previously authenticated as A.
 const deniedWrites=[
  ['profiles','id',a.id,{display_name:'Cross-account overwrite'}],
  ['higher_selves','user_id',a.id,{name:'Cross-account overwrite'}],
  ['personal_goals','user_id',a.id,{title:'Cross-account overwrite'}],
  ['personal_practice_checkins','user_id',a.id,{reflection:'Cross-account overwrite'}],
  ['interface_preferences_v1','user_id',a.id,{active_theme_id:'earth-clay'}],
  ['world_drafts','id',a.draft,{layout:{...a.saved.layout,name:'Cross-account overwrite'}}]
 ];
 for(const [table,key,value,patch] of deniedWrites){
  assert.deepEqual(ok(await switching.from(table).update(patch).eq(key,value).select(key)),[],table+' switched-account write denial');
 }
 await assertPrivate(a,b,contribution.xp);
 assert.ok((await rpc(switching,'append_project_log_v1',{p_project:a.project,p_task:a.task,p_id:crypto.randomUUID(),p_body:'Cross-account write denied'})).error);
 ok(await switching.auth.signOut({scope:'local'}));
 assert.ok((await card(switching)).error);assert.ok((await consent(switching)).error);
 assert.deepEqual(ok(await events(switching)),[]);
 const switchedAgain=await switchAccount(a);await assertPrivate(switchedAgain,b,contribution.xp);assert.deepEqual(ok(await card(switching)),aCard);
 // Owner edit made through the returning client must persist in the original client.
 const editedLayout={...a.saved.layout,name:'Fixture A updated world'};
 const updated=ok(await switching.from('world_drafts').update({layout:editedLayout}).eq('id',a.draft).select('id,layout').single());
 assert.deepEqual(updated,{id:a.draft,layout:editedLayout});
 a.saved.layout=editedLayout;
 await assertPrivate(a,b,contribution.xp);await assertPrivate(b,a);
 ok(await switching.auth.signOut({scope:'local'}));
 // Independent withdrawal: A loses event/consent access; B retains it.
 ok(await rpc(a.c,'leave_community',{p_node:node}));
 assert.deepEqual(ok(await events(a.c)),[]);assert.equal(ok(await events(b.c))[0].id,event);
 ok(await rpc(a.c,'join_community',{p_node:node}));
 const revoked=ok(await rpc(a.c,'revoke_zome_consent_v1',{p_id:zome,p_version:version,p_expected:0}));
 assert.equal(revoked.status,'revoked');assert.equal(ok(await consent(a.c)),false);assert.equal(ok(await consent(b.c)),true);
 const registry=ok(await rpc(a.c,'reviewed_zome_manifest_v1',{p_id:zome,p_version:version}));
 const renewed=ok(await rpc(a.c,'set_zome_consent_v1',{p_id:zome,p_version:version,p_registry_revision:registry.revision,p_digest:digest,p_selected:[permission],p_expected:revoked.revision,p_consent:true}));
 assert.equal(renewed.revision,revoked.revision+1);assert.ok((await rpc(a.c,'revoke_zome_consent_v1',{p_id:zome,p_version:version,p_expected:0})).error);
 await assertPrivate(a,b,contribution.xp);await assertPrivate(b,a);
 // Prove a positive visibility control immediately before revoking A's session.
 await new Promise(r=>setTimeout(r,300));ok(await roomCall(a.c,'poll',{x:0,z:0}));
 await new Promise(r=>setTimeout(r,300));
 const beforeLogout=ok(await roomCall(b.c,'poll',{x:0,z:0}));
 assert.ok(beforeLogout.peers.some(p=>p.name==='Fixture A'),'A visible immediately before logout');
 // Exercise durable chat and receipts before logout/deletion, not merely empty-table checks.
 const aMessage=crypto.randomUUID(),bMessage=crypto.randomUUID();
 const msg=(c,id,text)=>roomCall(c,'chat',{id,text,scope:'room'});
 await new Promise(r=>setTimeout(r,300));
 ok(await msg(a.c,aMessage,'Disposable message A'));
 await new Promise(r=>setTimeout(r,300));
 const bChat=ok(await msg(b.c,bMessage,'Disposable message B'));
 assert.ok(bChat.lines.some(l=>l.messageId===aMessage&&l.text==='Disposable message A'));
 assert.ok(bChat.lines.some(l=>l.messageId===bMessage&&l.text==='Disposable message B'));
 for(const id of [aMessage,bMessage]){
  assert.equal(sql("select count(*) from playground_private.social_room_messages where id='"+id+"'"),'1');
  assert.equal(sql("select count(*) from playground_private.social_room_receipts where message='"+id+"'"),'2');
 }

 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.session.access_token}}});
 ok(await a.c.auth.signOut({scope:'global'}));
 for(const [table,col] of ownTables)assert.deepEqual(ok(await stale.from(table).select(col)),[],table+' stale session');
 assert.equal(ok(await card(stale)),null);assert.equal(ok(await consent(stale)),false);
 assert.deepEqual(ok(await events(stale)),[]);assert.ok((await roomCall(stale,'poll',{x:0,z:0})).error);
 assert.ok((await rpc(stale,'community_ledger_v1')).error);
 assert.equal(ok(await rpc(stale,'project_progress_v1',{p_project:a.project})),null);
 for(const table of ['project_tasks_v1','project_logs_v1','project_task_links_v1'])assert.deepEqual(ok(await stale.from(table).select('*')),[],table+' stale session');
 assert.ok((await rpc(stale,'append_project_log_v1',{p_project:a.project,p_task:a.task,p_id:crypto.randomUUID(),p_body:'Stale write'})).error);
 await new Promise(r=>setTimeout(r,260));
 const liveB=ok(await roomCall(b.c,'poll',{x:0,z:0}));
 assert.ok(!liveB.peers.some(p=>p.name==='Fixture A'),'revoked room peer immediately hidden');
 const l=ok(await service.auth.admin.generateLink({type:'magiclink',email:a.session.user.email}));
 const reauth=ok(await a.c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 await assertPrivate(a,b,contribution.xp);assert.deepEqual(ok(await card(a.c)),aCard);
 const deleted=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+reauth.access_token}}});
 ok(await rpc(a.c,'delete_my_account'));
 for(const [table,col] of ownTables){
  assert.deepEqual(ok(await service.from(table).select(col).eq(col,a.id)),[],table+' deletion cascade');
  assert.deepEqual(ok(await deleted.from(table).select(col)),[],table+' deleted token');
 }
 for(const table of ['project_tasks_v1','project_logs_v1'])assert.deepEqual(ok(await service.from(table).select('id').eq('project_id',a.project)),[],table+' deletion cascade');
 assert.deepEqual(ok(await service.from('project_task_links_v1').select('task_id').eq('task_id',task)),[]);
 assert.deepEqual(ok(await service.from('verified_contributions').select('instance_id').eq('instance_id',contribution.instance)),[]);
 assert.deepEqual(ok(await service.from('mission_instances').select('id').eq('id',contribution.instance)),[]);
 assert.equal(sql("select count(*) from playground_private.world_room_members where user_id='"+a.id+"'"),'0');
 assert.equal(sql("select count(*) from playground_private.social_room_members where uid='"+a.id+"'"),'0');
 assert.equal(sql("select count(*) from playground_private.social_room_messages where sender='"+a.id+"'"),'0');
 assert.equal(sql("select count(*) from playground_private.social_room_receipts where recipient='"+a.id+"'"),'0');
 assert.equal(sql("select count(*) from playground_private.social_room_receipts where message='"+aMessage+"'"),'0');
 assert.equal(sql("select count(*) from playground_private.social_room_messages where id='"+bMessage+"' and sender='"+b.id+"'"),'1');
 assert.equal(sql("select count(*) from playground_private.social_room_receipts where message='"+bMessage+"' and recipient='"+b.id+"'"),'1');

 assert.equal(ok(await card(deleted)),null);assert.equal(ok(await consent(deleted)),false);assert.deepEqual(ok(await events(deleted)),[]);
 assert.ok((await roomCall(deleted,'poll',{x:0,z:0})).error);
 await assertPrivate(b,a);assert.deepEqual(ok(await card(b.c)),bCard);
 console.log('PASS B-14 integrated privacy, character, practice, preferences, membership, independent review, exact-once XP parity, ledger, projects, world drafts, room session, event reads, consent, logout, deletion and unaffected second account');
}finally{
 for(const id of users)await service.auth.admin.deleteUser(id);
 await service.from('missions').delete().eq('id',mission);
 await service.from('nodes').delete().eq('id',node);
 await service.from('zome_registry_v1').delete().eq('id',zome);
 await service.from('zome_permission_policy_v1').delete().eq('permission',permission);
}
