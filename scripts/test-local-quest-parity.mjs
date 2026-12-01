import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {runQuestParity} from './lib/quest-parity.mjs';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');
const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);if(r.data===null)throw Error('Null result');return r.data};
async function user(role){const email=crypto.randomUUID()+'@example.com';const u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const c=createClient(url,process.env.ANON_KEY,opts);check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token}));if(role){const r=await service.from('roles').insert({user_id:u.id,role});if(r.error)throw r.error;}return {c,id:u.id}}
const a=await user(),b=await user(),steward=await user('steward'),admin=await user('admin');
const ref={id:'education-03',version:1};const p=await admin.c.from('missions').update({status:'published',capacity:10,ends_at:'2099-01-01'}).eq('id',ref.id).eq('version',ref.version);if(p.error)throw p.error;
const rpc=(u,n,args)=>u.c.rpc(n,args).then(r=>{if(r.error)throw Error(r.error.message);return r.data});
const adapter=u=>({listMissions:filters=>rpc(u,'list_missions',{p_filters:filters}),getMission:r=>rpc(u,'get_mission',{p_ref:r}),getMyMissions:cursor=>rpc(u,'my_missions',{p_cursor:cursor??null}),acceptMission:(r,k)=>rpc(u,'accept_mission',{p_ref:r,p_key:k}),submitEvidence:(i,v,e,k)=>rpc(u,'submit_evidence',{p_instance:i,p_revision:v,p_evidence:e,p_key:k}),getProgress:()=>rpc(u,'get_progress',{}),getRewardStatus:i=>rpc(u,'get_reward_status',{p_instance:i})});
const result=await runQuestParity({first:adapter(a),second:adapter(b),ref,category:'education',stageEvidence:(i,v)=>rpc(a,'stage_text',{p_instance:i,p_revision:v,p_text:'Synthetic local translation of an approved learning resource; fixture only.'}),independentReview:async(i,v)=>{await rpc(admin,'assign_review',{p_instance:i,p_reviewer:steward.id});await rpc(steward,'review_contribution',{p_instance:i,p_revision:v,p_decision:'verified',p_reason:'Synthetic independent review only'});}});
console.log('PASS actual local Supabase shared quest parity contract',JSON.stringify(result));
