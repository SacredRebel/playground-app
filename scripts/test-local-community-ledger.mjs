import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','disposable only');
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};
async function user(role){const email=crypto.randomUUID()+'@example.com';const u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const c=createClient(url,process.env.ANON_KEY,opts);const session=check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;if(role)check(await service.from('roles').insert({user_id:u.id,role}));return {c,id:u.id,session}}
const [a,b,steward,admin]=await Promise.all([user(),user(),user('steward'),user('admin')]);
const suffix=crypto.randomUUID(),nodes=['ledger-a-'+suffix,'ledger-b-'+suffix],mid='ledger-'+suffix,item='fixture-'+suffix;
const ledger=(u,p={})=>u.c.rpc('community_ledger_v1',p);
const edge=(u,body)=>fetch(url+'/functions/v1/wallet-proof',{method:'POST',headers:{origin:'http://127.0.0.1:8080',authorization:'Bearer '+u.session.access_token,apikey:process.env.ANON_KEY,'content-type':'application/json'},body:JSON.stringify(body)});
try{
 assert.ok((await guest.rpc('community_ledger_v1')).error);
 assert.ok((await ledger(a,{p_limit:0})).error);
 assert.ok((await ledger(a,{p_limit:101})).error);
 assert.ok((await ledger(a,{p_before_key:'invalid'})).error);
 const empty=check(await ledger(a));assert.equal(empty.schemaVersion,1);assert.deepEqual(empty.items,[]);assert.equal(empty.nextCursor,null);assert.equal(empty.progress.verifiedXp,0);assert.equal(empty.wallet.status,'unlinked');assert.equal(empty.privatePractice,'excluded');assert.equal(empty.simulatedAchievements,'excluded');
 const edgeEmpty=await edge(a,{action:'ledger'});assert.equal(edgeEmpty.status,200,await edgeEmpty.clone().text());assert.deepEqual(await edgeEmpty.json(),empty);
 assert.equal((await edge(a,{action:'ledger',address:'11111111111111111111111111111111'})).status,400);
 assert.equal((await edge(a,{action:'ledger',mint:'11111111111111111111111111111111'})).status,400);
 const row={name:'Disposable ledger fixture',description:'Local test only',region:'north-america',status:'verified',source_url:'https://example.com',consent_confirmed:true,verification_confirmed:true,public_opt_in:true,node_type:'community'};
 check(await service.from('nodes').insert(nodes.map(id=>({...row,id}))));
 for(const id of nodes)check(await a.c.rpc('join_community',{p_node:id}));
 // Tie both timestamps deliberately to test the second ordering key.
 check(await service.from('community_memberships').update({joined_at:'2026-01-01T00:00:00Z'}).eq('user_id',a.id));
 assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='membership').length,2);
 assert.deepEqual(check(await ledger(b)).items,[]);
 const draft=check(await service.from('missions').select('*').eq('id','energy-04').eq('version',1).single());
 check(await service.from('missions').insert({...draft,id:mid,status:'published',capacity:2,ends_at:'2099-01-01'}));
 const ref={id:mid,version:1};const i=check(await a.c.rpc('accept_mission',{p_ref:ref,p_key:'ledger-accept'})).instanceId;
 const e=check(await a.c.rpc('stage_text',{p_instance:i,p_revision:0,p_text:'Disposable ledger observations '+suffix}));
 const submit={p_instance:i,p_revision:0,p_evidence:[e],p_key:'ledger-submit'};
 check(await a.c.rpc('submit_evidence',submit));check(await a.c.rpc('submit_evidence',submit));
 assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='contribution').length,0);
 assert.ok((await a.c.rpc('review_contribution',{p_instance:i,p_revision:1,p_decision:'verified',p_reason:'self'})).error);
 check(await admin.c.rpc('assign_review',{p_instance:i,p_reviewer:steward.id}));
 const review={p_instance:i,p_revision:1,p_decision:'verified',p_reason:'Independent disposable verification'};
 (await Promise.all([steward.c.rpc('review_contribution',review),steward.c.rpc('review_contribution',review)])).forEach(check);
 const own=check(await ledger(a));assert.deepEqual(own.progress,check(await a.c.rpc('get_progress')));assert.equal(own.progress.verifiedXp,draft.xp);assert.equal(own.progress.completedCount,1);assert.equal(own.items.filter(x=>x.kind==='contribution').length,1);assert.equal(own.items.find(x=>x.kind==='mission').verification,'independent_review');
 assert.deepEqual(check(await ledger(b)).items,[]);assert.deepEqual(check(await ledger(steward)).items,[]);assert.deepEqual(check(await ledger(admin)).items,[]);
 assert.ok((await a.c.from('community_item_catalog_v1').insert({item_id:item,name:'Fixture badge',slot:'badge',approved:true})).error);
 check(await service.from('community_item_catalog_v1').insert({item_id:item,name:'Fixture badge',slot:'badge'}));
 check(await service.from('community_item_grants_v1').insert({instance_id:i,item_id:item}));
 const rawGrants=u=>u.c.from('community_item_grants_v1').select('*').eq('instance_id',i);
 const rawCatalog=u=>u.c.from('community_item_catalog_v1').select('*').eq('item_id',item);
 async function hidden(u){assert.deepEqual(check(await rawGrants(u)),[]);assert.deepEqual(check(await rawCatalog(u)),[]);}
 async function visible(u){
  const grants=check(await rawGrants(u)),catalog=check(await rawCatalog(u));
  assert.equal(grants.length,1);assert.equal(grants[0].item_id,item);
  assert.equal(catalog.length,1);assert.equal(catalog[0].item_id,item);assert.equal(catalog[0].approved,true);
 }
 assert.ok((await guest.from('community_item_grants_v1').select('*')).error);
 assert.ok((await guest.from('community_item_catalog_v1').select('*')).error);
 assert.equal(check(await service.from('community_item_grants_v1').select('*').eq('instance_id',i)).length,1);
 assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='inventory').length,0);
 // Regression: before approval the old raw grant policy exposed the identifier.
 for(const u of [a,b,steward,admin])await hidden(u);
 check(await service.from('community_item_catalog_v1').update({approved:true}).eq('item_id',item));
 assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='inventory').length,1);
 await visible(a);for(const u of [b,steward,admin])await hidden(u);
 check(await service.from('community_item_catalog_v1').update({approved:false}).eq('item_id',item));
 await hidden(a);assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='inventory').length,0);
 check(await service.from('community_item_catalog_v1').update({approved:true}).eq('item_id',item));
 await visible(a);assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='inventory').length,1);
 const revokedClient=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.session.access_token}}});
 check(await a.c.auth.signOut({scope:'global'}));
 await hidden({c:revokedClient});assert.ok((await revokedClient.rpc('community_ledger_v1')).error);
 const relink=check(await service.auth.admin.generateLink({type:'magiclink',email:a.session.user.email}));
 a.session=check(await a.c.auth.verifyOtp({type:'email',token_hash:relink.properties.hashed_token})).session;
 await visible(a);
 assert.equal(check(await b.c.from('community_item_grants_v1').select('*')).length,0);
 assert.equal(check(await b.c.from('community_item_catalog_v1').select('*')).length,0);
 assert.ok((await a.c.from('community_item_grants_v1').insert({instance_id:i,item_id:item})).error);
 const all=check(await ledger(a)).items;let cursor=null,seen=[];
 do{const p=check(await ledger(a,{p_limit:1,...(cursor?{p_before_at:cursor.beforeAt,p_before_key:cursor.beforeKey}:{})}));seen.push(...p.items);cursor=p.nextCursor;assert.ok(seen.length<=all.length)}while(cursor);
 assert.deepEqual(seen,all);assert.equal(new Set(seen.map(x=>x.key)).size,all.length);
 check(await service.from('community_item_grants_v1').update({revoked_at:new Date().toISOString()}).eq('instance_id',i).eq('item_id',item));
 assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='inventory').length,0);
 for(const u of [a,b,steward,admin])await hidden(u);
 assert.equal(check(await service.from('community_item_grants_v1').select('*').eq('instance_id',i)).length,1,'revocation preserves audit record');
 check(await a.c.rpc('leave_community',{p_node:nodes[0]}));assert.equal(check(await ledger(a)).items.filter(x=>x.kind==='membership').length,1);
 check(await service.from('nodes').update({public_opt_in:false}).eq('id',nodes[1]));assert.equal(check(await ledger(a)).items.find(x=>x.kind==='membership').status,'unavailable');
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.session.access_token}}});
 check(await a.c.rpc('delete_my_account'));assert.ok((await stale.rpc('community_ledger_v1')).error);
 assert.ok((await edge(a,{action:'ledger'})).status>=400);
 assert.equal(check(await service.from('community_item_grants_v1').select('*').eq('instance_id',i)).length,0);
 assert.equal(check(await service.from('community_memberships').select('*').eq('user_id',a.id)).length,0);
 assert.equal(check(await service.from('verified_contributions').select('*').eq('participant',a.id)).length,0);
 console.log('PASS B-08 raw and aggregate inventory approval, withdrawal, outsider isolation, session revocation, reload and grant revocation');
 console.log('PASS B-08 empty, memberships, independent review replay, XP parity, role isolation, approved inventory, pagination, revocation and deletion');
}finally{
 for(const u of [a,b,steward,admin])await service.auth.admin.deleteUser(u.id);
 await service.from('community_item_catalog_v1').delete().eq('item_id',item);
 await service.from('nodes').delete().in('id',nodes);
 await service.from('missions').delete().eq('id',mid);
}

// B-09: check the pinned installation in CI until the workflow runs this gate directly.
// Preserve the standalone B-08 ledger acceptance and all preceding assertions.
if (process.env.GITHUB_ACTIONS === 'true') await import('./test-local-portable-character-gate.mjs');
