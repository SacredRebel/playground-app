// B-13 candidate durable consent acceptance; real disposable accounts, no runtime or hosted access.
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','disposable only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY);
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const client=()=>createClient(url,process.env.ANON_KEY,opts),service=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const users=[],suffix=crypto.randomUUID().slice(0,12),id='b13-'+suffix,version='1.0.0',perms=['fixture.read-'+suffix,'fixture.write-'+suffix];
async function user(){
 const email='b13-'+crypto.randomUUID()+'@example.com';const u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);
 const c=client(),l=ok(await service.auth.admin.generateLink({type:'magiclink',email}));const session=ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 return {c,id:u.id,session};
}
const key={p_id:id,p_version:version},digest='a'.repeat(64),sharedId=id+'-shared',independentId=id+'-independent';
const registry='zome_registry_v1',policy='zome_permission_policy_v1',consents='zome_account_consents_v1';
const read=c=>c.rpc('reviewed_zome_manifest_v1',key);
const check=(c,p=perms[0])=>c.rpc('check_zome_consent_v1',{...key,p_permission:p});
const set=(c,patch={})=>c.rpc('set_zome_consent_v1',{...key,p_registry_revision:2,p_digest:digest,p_selected:[perms[0]],p_expected:-1,p_consent:true,...patch});
const revoke=(c,rev)=>c.rpc('revoke_zome_consent_v1',{...key,p_expected:rev});
try{
 const a=await user(),b=await user(),admin=await user(),guest=client();
 ok(await service.from('roles').insert({user_id:admin.id,role:'admin'}));
 ok(await service.from(policy).insert(perms.map(permission=>({permission,enabled:true}))));
 ok(await service.from(registry).insert({id,version,title:'Fixture module only',bundle_sha256:digest,permissions:perms}));
 assert.equal(ok(await read(a.c)),null);assert.ok((await read(guest)).error);
 assert.ok((await set(a.c)).error);
 ok(await service.from(registry).update({status:'approved'}).eq('id',id).eq('version',version));
 const reviewed=ok(await read(a.c));assert.equal(reviewed.revision,2);assert.equal(reviewed.manifest.bundleSha256,digest);
 // Registry text validation matches the JS manifest Unicode scalar bounds.
 const unicodeId=id+'-unicode',unicode={id:unicodeId,version,title:'🌱'.repeat(100),description:'🌍'.repeat(400),bundle_sha256:digest,permissions:[],status:'approved'};
 ok(await service.from(registry).insert(unicode));
 try {
  const projection=ok(await a.c.rpc('reviewed_zome_manifest_v1',{p_id:unicodeId,p_version:version}));
  assert.equal(projection.manifest.title,unicode.title);assert.equal(projection.manifest.description,unicode.description);
  for(const patch of [{title:'🌱'.repeat(101)},{description:'🌍'.repeat(401)},{title:'\u00a0Fixture\ufeff'},{title:'\t'},{description:'bad\u007f'}])
   assert.equal((await service.from(registry).update(patch).eq('id',unicodeId).eq('version',version)).error?.code,'23514','registry text constraint');
 } finally {ok(await service.from(registry).delete().eq('id',unicodeId).eq('version',version));}
 assert.deepEqual(reviewed.manifest.permissions,perms);
 assert.equal(ok(await check(a.c)),false);
 for(const patch of [{p_consent:false},{p_consent:null},{p_registry_revision:1},{p_digest:'b'.repeat(64)},{p_selected:['unapproved']},{p_selected:[perms[0],perms[0]]},{p_selected:[null]},{p_expected:0}])
  assert.ok((await set(a.c,patch)).error,JSON.stringify(patch));
 const pair=await Promise.all([set(a.c),set(a.c)]);pair.forEach(ok);assert.deepEqual(pair[0].data,pair[1].data);
 assert.equal(pair[0].data.user_id,a.id);assert.equal(pair[0].data.revision,0);
 assert.equal(ok(await check(a.c)),true);assert.equal(ok(await check(a.c,perms[1])),false);
 for(const c of [b.c,admin.c]){assert.equal(ok(await check(c)),false);assert.deepEqual(ok(await c.from(consents).select('*')),[]);}
 assert.ok((await check(guest)).error);
 // Direct table denial must be authorization failure, not a malformed request or network error.
 const denied=(r,label)=>assert.equal(r.error?.code,'42501',label+' must deny raw access');
 for(const c of [a.c,b.c,admin.c,guest]){
  denied(await c.from(registry).select('*'),'Raw registry read');
  denied(await c.from(policy).select('*'),'Raw policy read');
  denied(await c.from(registry).update({status:'withdrawn'}).eq('id',id),'Raw registry update');
  denied(await c.from(policy).update({enabled:false}).eq('permission',perms[0]),'Raw policy update');
  denied(await c.from(consents).insert({user_id:b.id,zome_id:id,version,registry_revision:2,bundle_sha256:digest,permissions:[perms[0]],status:'active'}),'Raw consent insert');
  denied(await c.from(consents).update({permissions:perms}).eq('user_id',a.id),'Raw consent update');
  denied(await c.from(consents).delete().eq('user_id',a.id),'Raw consent delete');
 }
 assert.equal(ok(await check(a.c)),true,'denied writes cannot alter legitimate existing grant');
 assert.equal(ok(await check(b.c)),false,'denied raw insert cannot create grant');
 // A policy epoch invalidates every registry that includes the permission, but not unrelated modules.
 for(const [moduleId,permission] of [[sharedId,perms[0]],[independentId,perms[1]]]){
  ok(await service.from(registry).insert({id:moduleId,version,title:'Independent reviewed fixture',bundle_sha256:digest,permissions:[permission],status:'approved'}));
  const keyFor={p_id:moduleId,p_version:version};
  const manifest=ok(await b.c.rpc('reviewed_zome_manifest_v1',keyFor));
  assert.equal(manifest.revision,1);
  ok(await b.c.rpc('set_zome_consent_v1',{...keyFor,p_registry_revision:manifest.revision,p_digest:digest,p_selected:[permission],p_expected:-1,p_consent:true}));
  assert.equal(ok(await b.c.rpc('check_zome_consent_v1',{...keyFor,p_permission:permission})),true);
 }
 const checkModule=(moduleId,permission)=>b.c.rpc('check_zome_consent_v1',{p_id:moduleId,p_version:version,p_permission:permission});
 const readModule=moduleId=>b.c.rpc('reviewed_zome_manifest_v1',{p_id:moduleId,p_version:version});
 assert.equal((await service.from(registry).update({id:sharedId+'-changed'}).eq('id',sharedId).eq('version',version)).error?.code,'P0001','registry identity must be immutable');
 ok(await service.from(policy).update({enabled:false}).eq('permission',perms[0]));
 assert.equal(ok(await checkModule(sharedId,perms[0])),false);
 assert.equal(ok(await readModule(sharedId)),null);
 assert.equal(ok(await checkModule(independentId,perms[1])),true);
 assert.equal(ok(await readModule(independentId)).revision,1);
 assert.equal(ok(await check(a.c)),false);assert.equal(ok(await read(a.c)),null);
 assert.ok((await set(a.c,{p_expected:0})).error);
 ok(await service.from(policy).update({enabled:true}).eq('permission',perms[0]));
 assert.equal(ok(await check(a.c)),false,'policy reapproval must not silently reactivate consent');
 assert.equal(ok(await checkModule(sharedId,perms[0])),false,'shared module needs new explicit consent after policy reapproval');
 assert.equal(ok(await readModule(sharedId)).revision,3);
 assert.equal(ok(await checkModule(independentId,perms[1])),true);
 assert.equal(ok(await readModule(independentId)).revision,1);
 const reapproved=ok(await read(a.c));assert.equal(reapproved.revision,4);
 assert.ok((await set(a.c,{p_expected:0})).error,'old registry epoch rejected');
 ok(await service.from(registry).update({description:'Revised reviewed description'}).eq('id',id).eq('version',version));
 const current=ok(await read(a.c));assert.equal(current.revision,5);assert.equal(ok(await check(a.c)),false);
 assert.ok((await set(a.c,{p_expected:0,p_registry_revision:reapproved.revision})).error);
 const revised=ok(await set(a.c,{p_expected:0,p_registry_revision:current.revision,p_selected:perms}));assert.equal(revised.revision,1);
 assert.equal(ok(await check(a.c,perms[1])),true);
 // Independent account grant is persisted and never overwritten by A's revoke/renew/delete.
 const bGrant=ok(await set(b.c,{p_registry_revision:current.revision,p_selected:[perms[0]]}));
 assert.equal(bGrant.user_id,b.id);assert.equal(bGrant.revision,0);
 assert.equal(ok(await check(b.c)),true);assert.deepEqual(ok(await a.c.from(consents).select('*').eq('user_id',b.id)),[]);
 const revoked=ok(await revoke(a.c,1));assert.equal(revoked.status,'revoked');assert.deepEqual(revoked.permissions,[]);
 assert.deepEqual(ok(await revoke(a.c,1)),revoked);
 assert.equal(ok(await check(a.c)),false);assert.ok((await set(a.c,{p_expected:1,p_registry_revision:current.revision})).error);
 assert.equal(ok(await check(b.c)),true,'A revocation must not revoke B');
 const fresh=ok(await set(a.c,{p_expected:2,p_registry_revision:current.revision}));assert.equal(fresh.revision,3);
 assert.equal(ok(await check(a.c)),true);
 assert.ok((await revoke(a.c,1)).error,'stale revoke must not erase renewed consent at same registry epoch');
 assert.equal(ok(await check(a.c)),true);
 // Same-account consent mutation and revocation race against one revision.
 const concurrent=await Promise.all([
  set(a.c,{p_expected:3,p_registry_revision:current.revision,p_selected:[perms[1]]}),
  revoke(a.c,3)
 ]);
 assert.equal(concurrent.filter(x=>!x.error).length,1,'only one conflicting consent mutation may win');
 const winner=concurrent.find(x=>!x.error).data,loser=concurrent.find(x=>x.error).error;
 assert.equal(loser.message,'Consent revision conflict');assert.equal(winner.revision,4);
 assert.deepEqual(ok(await a.c.from(consents).select('*').single()),winner);
 assert.equal(ok(await check(a.c)),false);
 assert.equal(ok(await check(a.c,perms[1])),winner.status==='active');
 assert.equal(ok(await check(b.c)),true,'concurrent mutation cannot affect B');
 const renewedAfterRace=ok(await set(a.c,{p_expected:4,p_registry_revision:current.revision}));
 assert.equal(renewedAfterRace.revision,5);assert.equal(ok(await check(a.c)),true);
 assert.equal((await revoke(a.c,3)).error?.message,'Consent revision conflict');
 assert.equal(ok(await check(a.c)),true);
 ok(await service.from(registry).update({status:'withdrawn'}).eq('id',id).eq('version',version));
 assert.equal(ok(await check(a.c)),false);assert.equal(ok(await read(a.c)),null);
 assert.equal(ok(await check(b.c)),false,'registry withdrawal must revoke access for every account');
 assert.equal(ok(await revoke(a.c,5)).status,'revoked');
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.session.access_token}}});
 ok(await a.c.auth.signOut({scope:'global'}));assert.deepEqual(ok(await stale.from(consents).select('*')),[]);assert.equal(ok(await check(stale)),false);
 assert.ok((await revoke(stale,6)).error);
 const link=ok(await service.auth.admin.generateLink({type:'magiclink',email:a.session.user.email}));ok(await a.c.auth.verifyOtp({type:'email',token_hash:link.properties.hashed_token}));
 ok(await a.c.rpc('delete_my_account'));
 assert.deepEqual(ok(await service.from(consents).select('*').eq('user_id',a.id)),[]);
 assert.equal(ok(await check(b.c)),false);
 assert.deepEqual(ok(await b.c.from(consents).select('*').eq('user_id',b.id).eq('zome_id',id).eq('version',version)),[bGrant],'deleting A must preserve B consent record even when registry is withdrawn');
 assert.equal(ok(await checkModule(independentId,perms[1])),true,'deleting A cannot revoke B unrelated grant');
 console.log('PASS B-13 real Auth, explicit consent, digest/revision binding, privilege isolation, policy withdrawal, replay-safe revoke, stale session and deletion');
}finally{
 for(const uid of users)await service.auth.admin.deleteUser(uid);
 await service.from(registry).delete().in('id',[id,sharedId,independentId]);
 await service.from(policy).delete().in('permission',perms);
}
