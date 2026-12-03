import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {makeIdentityLinker} from './lib/shared-identity.mjs';
import {makeIdentityStore} from './lib/shared-identity-store.mjs';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');
const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};
const users=[];
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const client=createClient(url,process.env.ANON_KEY,opts);check(await client.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token}));return {id:u.id,client}}
const a=await account(),b=await account(),remote=crypto.randomUUID(),other=crypto.randomUUID();
const sessions={gameSession:a.id+':g1',lemuriaSession:remote+':l1'};
const consent={consent:true,consentVersion:'shared-identity-v1'};
const api=makeIdentityLinker({verifySession:async(issuer,handle)=>{const [subject,sessionId]=handle.split(':');return {issuer,subject,sessionId,active:true,anonymous:false,verifiedAt:Date.now(),expiresAt:Date.now()+60000}},store:makeIdentityStore(service)});
try{
 const p={p_nonce:'a'.repeat(64),p_game:a.id,p_lemuria:remote,p_game_session:'b'.repeat(64),p_lemuria_session:'c'.repeat(64)};
 for(const client of [guest,a.client,b.client]){
  assert.ok((await client.rpc('identity_link_prepare',p)).error);
  assert.ok((await client.rpc('identity_link_consume',{...p,p_consent:'shared-identity-v1'})).error);
  assert.ok((await client.rpc('identity_link_unlink',{p_game:a.id,p_lemuria:remote})).error);
 }
 const ch=await api.prepare(sessions);
 await assert.rejects(api.confirm({...sessions,...ch,...consent,lemuriaSession:other+':l1'}));
 const results=await Promise.allSettled([api.confirm({...sessions,...ch,...consent}),api.confirm({...sessions,...ch,...consent})]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 const conflict={...sessions,gameSession:b.id+':g2'},c=await api.prepare(conflict);await assert.rejects(api.confirm({...conflict,...c,...consent}));
 const stale=await api.prepare(sessions);await api.unlink({...sessions,confirm:true});await assert.rejects(api.confirm({...sessions,...stale,...consent}));
 const fresh=await api.prepare(conflict);await api.confirm({...conflict,...fresh,...consent});
 await api.unlink({...conflict,confirm:true});
 console.log('PASS isolated durable identity store: service-only RPC, exact bindings, concurrent replay, uniqueness, unlink and challenge invalidation. Issuers are synthetic.');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}
