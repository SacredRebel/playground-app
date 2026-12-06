// Real disposable Auth/RLS acceptance for B-12 read-only draft; no hosted database.
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','disposable only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY);
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const client=()=>createClient(url,process.env.ANON_KEY,opts);
const guest=client(),accounts=[],nodes=[];
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const denied=(r,code,label)=>{assert.equal(r.error?.code,code,label+': expected '+code+', received '+(r.error?.code??'success'));};
async function user(){
 const email='b12-'+crypto.randomUUID()+'@example.com';
 const u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;
 accounts.push(u.id);
 const c=client(),link=ok(await service.auth.admin.generateLink({type:'magiclink',email}));
 const session=ok(await c.auth.verifyOtp({type:'email',token_hash:link.properties.hashed_token})).session;
 return {c,session,id:u.id};
}
const node=async(patch={})=>{
 const id='b12-'+crypto.randomUUID();nodes.push(id);
 ok(await service.from('nodes').insert({id,name:'Disposable event node',description:'Test only',region:'north-america',
 status:'verified',node_type:'community',public_opt_in:true,consent_confirmed:true,verification_confirmed:true,source_url:'https://example.com',...patch}));
 return id;
};
const events='community_events_v1',rpc=(c,id)=>c.rpc('community_events',{p_node:id});
const now=Date.now(),at=ms=>new Date(now+ms).toISOString(),hour=3600000;
const make=(node_id,patch={})=>({id:crypto.randomUUID(),node_id,title:'Disposable approved event',summary:'Fixture only',
 // PostgREST bulk inserts union keys across rows; make the safe default explicit on every fixture.
 status:'published',public_copy_approved:true,physical_permission_confirmed:false,audience:'public',format:'online',starts_at:at(hour),ends_at:at(2*hour),...patch});
const insert=async(...rows)=>{ok(await service.from(events).insert(rows));return rows;};
const ids=rows=>rows.map(x=>x.id);
const fields=['id','title','summary','status','startsAt','endsAt','format','locationLabel','url'].sort();
function assertRows(rows,expected){
 assert.deepEqual(ids(rows),expected);
 for(const row of rows){
  assert.deepEqual(Object.keys(row).sort(),fields);
  assert.equal(row.status,'published');assert.equal(row.url,null);
  assert.ok(Array.from(row.title).length<=140&&/\S/u.test(row.title),'projected title is nonblank and bounded');
  assert.ok(Date.parse(row.endsAt)>Date.now());assert.ok(Date.parse(row.endsAt)>Date.parse(row.startsAt));
  assert.ok(['Online','In world','North America'].includes(row.locationLabel));
 }
}
try{
 const a=await user(),b=await user(),revoked=await user(),steward=await user(),admin=await user();
 ok(await service.from('roles').insert([{user_id:steward.id,role:'steward'},{user_id:admin.id,role:'admin'}]));
 const publicNode=await node(),restricted=await node(),other=await node(),empty=await node();
 const forbidden=await Promise.all([node({status:'concept',verification_confirmed:false}),
  node({status:'concept',public_opt_in:false,consent_confirmed:false,verification_confirmed:false}),
  node({public_opt_in:false}),node({status:'proposal'}),node({node_type:'project'})]);
 const active=make(publicNode,{title:'A'.repeat(140),starts_at:at(-hour),ends_at:at(hour),format:'in_world'});
 const ties=Array.from({length:22},()=>make(publicNode));
 await insert(active,...ties,make(publicNode,{status:'draft',public_copy_approved:false}),make(publicNode,{status:'cancelled'}),
  make(publicNode,{starts_at:at(-2*hour),ends_at:at(-hour)}));
 const expected=[active.id,...ids(ties).sort()].slice(0,20);
 for(const c of [guest,a.c,b.c,steward.c,admin.c]){const rows=ok(await rpc(c,publicNode));assertRows(rows,expected);assert.equal(rows[0].title,active.title,'exact maximum title preserved');}
 const unicodeNode=await node();
 const unicodeEvent=make(unicodeNode,{title:'🌱'.repeat(140),summary:'🌍'.repeat(400)});
 await insert(unicodeEvent);
 for(const c of [guest,a.c]){const rows=ok(await rpc(c,unicodeNode));assertRows(rows,[unicodeEvent.id]);assert.equal(rows[0].title,unicodeEvent.title);assert.equal(rows[0].summary,unicodeEvent.summary);}
 for(const patch of [{title:'🌱'.repeat(141)},{summary:'🌍'.repeat(401)},{title:'\u00a0\u3000\ufeff'}])denied(await service.from(events).insert(make(unicodeNode,patch)),'23514','Unicode bounds/blank denial');
 // Explicit UTC wire precision and finite four-digit year boundaries.
 const timeNode=await node();
 const precise=make(timeNode,{starts_at:'2099-01-01T01:02:03.123456+02:00',ends_at:'2099-01-01T03:02:03.654321+02:00'});
 await insert(precise);
 for(const c of [guest,a.c]){
  const rows=ok(await rpc(c,timeNode));assertRows(rows,[precise.id]);
  assert.equal(rows[0].startsAt,'2098-12-31T23:02:03.123456Z');
  assert.equal(rows[0].endsAt,'2099-01-01T01:02:03.654321Z');
 }
 for(const patch of [
  {starts_at:'1999-12-31T23:59:59.999999Z'},
  {ends_at:'10000-01-01T00:00:00Z'},
  {starts_at:'-infinity'},
  {ends_at:'infinity'},
 ]) {
  const result=await service.from(events).insert(make(timeNode,patch));
  denied(result,'23514','Invalid timestamp boundary must violate CHECK');
 }
 assertRows(ok(await rpc(guest,timeNode)),[precise.id]);
 const members=make(restricted,{audience:'members'}),otherEvent=make(other,{format:'in_person',physical_permission_confirmed:true});
 await insert(members,otherEvent,...forbidden.map(id=>make(id)));
 const permissions=ok(await service.from(events).select('id,physical_permission_confirmed').in('id',[members.id,otherEvent.id]));
 assert.equal(permissions.find(x=>x.id===members.id)?.physical_permission_confirmed,false,'online row retains explicit safe default');
 assert.equal(permissions.find(x=>x.id===otherEvent.id)?.physical_permission_confirmed,true,'approved physical row retains explicit permission');
 assertRows(ok(await rpc(guest,other)),[otherEvent.id]);
 assert.equal(ok(await rpc(guest,other))[0].locationLabel,'North America');
 for(const id of [...forbidden,empty,'b12-unknown',null,'x'.repeat(256)])for(const c of [guest,a.c,admin.c])assert.deepEqual(ok(await rpc(c,id)),[]);
 for(const c of [guest,b.c,steward.c,admin.c])assert.deepEqual(ok(await rpc(c,restricted)),[]);
 ok(await a.c.rpc('join_community',{p_node:restricted}));ok(await revoked.c.rpc('join_community',{p_node:restricted}));
 assertRows(ok(await rpc(a.c,restricted)),[members.id]);assertRows(ok(await rpc(revoked.c,restricted)),[members.id]);
 ok(await revoked.c.rpc('leave_community',{p_node:restricted}));
 assert.deepEqual(ok(await rpc(revoked.c,restricted)),[]);
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.session.access_token}}});
 ok(await a.c.auth.signOut({scope:'global'}));
 const staleResult=await rpc(stale,restricted);
 if(staleResult.error)assert.ok([401,403].includes(staleResult.status));else assert.deepEqual(staleResult.data,[]);
 const link=ok(await service.auth.admin.generateLink({type:'magiclink',email:a.session.user.email}));
 ok(await a.c.auth.verifyOtp({type:'email',token_hash:link.properties.hashed_token}));
 assertRows(ok(await rpc(a.c,restricted)),[members.id]);
 // Mixed audience in the same verified node: revoked membership must never hide
 // the public record or reveal the restricted record. Revoke current member access
 // without relying on logout, and confirm fresh membership restores only allowed data.
 const mixed=await node();
 const mixedPublic=make(mixed,{starts_at:at(hour),ends_at:at(2*hour)});
 const mixedMember=make(mixed,{audience:'members',starts_at:at(2*hour),ends_at:at(3*hour)});
 await insert(mixedPublic,mixedMember);
 assertRows(ok(await rpc(guest,mixed)),[mixedPublic.id]);
 assertRows(ok(await rpc(b.c,mixed)),[mixedPublic.id]);
 ok(await a.c.rpc('join_community',{p_node:mixed}));
 assertRows(ok(await rpc(a.c,mixed)),[mixedPublic.id,mixedMember.id]);
 ok(await a.c.rpc('leave_community',{p_node:mixed}));
 assertRows(ok(await rpc(a.c,mixed)),[mixedPublic.id]);
 ok(await a.c.rpc('join_community',{p_node:mixed}));
 assertRows(ok(await rpc(a.c,mixed)),[mixedPublic.id,mixedMember.id]);
 // Cancel only the restricted event, then withdraw the node from verified discovery.
 ok(await service.from(events).update({status:'cancelled'}).eq('id',mixedMember.id));
 assertRows(ok(await rpc(a.c,mixed)),[mixedPublic.id]);
 ok(await service.from('nodes').update({status:'concept',verification_confirmed:false}).eq('id',mixed));
 for(const c of [guest,a.c,b.c,admin.c])assert.deepEqual(ok(await rpc(c,mixed)),[]);
 for(const c of [guest,a.c,b.c,steward.c,admin.c]){
  denied(await c.from(events).select('*'),'42501','Direct event read');
  denied(await c.from(events).insert(make(publicNode)),'42501','Direct event insert');
  denied(await c.from(events).update({status:'cancelled'}).eq('id',active.id),'42501','Direct event update');
  denied(await c.from(events).delete().eq('id',active.id),'42501','Direct event delete');
 }
 for(const patch of [{title:''},{title:' \t\n '},{title:'x'.repeat(141)},{title:' '.repeat(140)+'x'},{title:'x'+' '.repeat(140)},{summary:'x'.repeat(401)},{format:'unknown'},
  {audience:'unknown'},{ends_at:at(hour)},{starts_at:'infinity'},{public_copy_approved:false},
  {format:'in_person',physical_permission_confirmed:false}])
  denied(await service.from(events).insert(make(publicNode,patch)),'23514',JSON.stringify(patch));
 ok(await service.from(events).update({status:'cancelled'}).eq('id',active.id));
 assertRows(ok(await rpc(guest,publicNode)),ids(ties).sort().slice(0,20));
 ok(await service.from('nodes').update({public_opt_in:false}).eq('id',publicNode));
 assert.deepEqual(ok(await rpc(guest,publicNode)),[]);
 ok(await service.from('nodes').update({public_opt_in:false}).eq('id',restricted));
 assert.deepEqual(ok(await rpc(a.c,restricted)),[]);
 console.log('PASS B-12 disposable published-only, ordering/cap, cross-node isolation, membership/session revocation, raw write denial and withdrawal');
}finally{
 if(nodes.length)await service.from('nodes').delete().in('id',nodes);
 for(const id of accounts)await service.auth.admin.deleteUser(id);
}
