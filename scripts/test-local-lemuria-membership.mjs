// Account lifecycle and Lemuria membership on the disposable stack, with real Auth emails.
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {signInLink} from './fixtures/local-mail.mjs';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321','disposable only');
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),client=()=>createClient(url,process.env.ANON_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const users=[],seen=new Set(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const join=c=>c.rpc('join_community',{p_node:'lemuria'}),mine=async c=>ok(await c.rpc('list_my_communities'));
async function register(){
 const email='l63-'+crypto.randomUUID()+'@example.com',c=client();
 ok(await c.auth.signInWithOtp({email}));
 assert.equal((await c.auth.getSession()).data.session,null,'no session before the email is confirmed');
 const link=await signInLink(email,seen),session=ok(await c.auth.verifyOtp({token_hash:link.token_hash,type:link.type})).session;
 users.push(session.user.id);assert.ok(session.user.email_confirmed_at,'email confirmed');
 return {c,email,id:session.user.id,session,link};
}
async function login(c,email){await wait(1100);ok(await c.auth.signInWithOtp({email,options:{shouldCreateUser:false}}));const l=await signInLink(email,seen);return ok(await c.auth.verifyOtp({token_hash:l.token_hash,type:l.type})).session}
try{
 // Registration is refused for an unknown address whenever creation is off, and leaves no account behind.
 const stranger='l63-'+crypto.randomUUID()+'@example.com',refused=await client().auth.signInWithOtp({email:stranger,options:{shouldCreateUser:false}});
 assert.equal(refused.error?.code,'otp_disabled');
 assert.ok(!ok(await service.auth.admin.listUsers({perPage:1000})).users.some(u=>u.email===stranger));
 const a=await register(),b=await register();
 assert.ok((await client().auth.verifyOtp({token_hash:a.link.token_hash,type:a.link.type})).error,'a used link cannot sign in again');
 console.log('PASS registration, email confirmation, one-use links and creation-off refusal');

 const guest=client();assert.ok((await join(guest)).error);assert.ok((await guest.rpc('list_my_communities')).error);
 assert.ok((await a.c.rpc('join_community',{p_node:'black-mountain-ranch'})).error,'only Lemuria opened');
 assert.ok((await a.c.rpc('join_community',{p_node:null})).error);
 const node=ok(await service.from('nodes').select('status,public_opt_in,verification_confirmed').eq('id','lemuria').single());
 assert.deepEqual(node,{status:'concept',public_opt_in:false,verification_confirmed:false},'opening membership does not publish or verify');
 for(const r of await Promise.all([join(a.c),join(a.c),join(a.c)]))ok(r);
 assert.deepEqual(await mine(a.c),[{id:'lemuria',name:'Lemuria',status:'online member'}]);
 assert.deepEqual(await mine(b.c),[]);assert.deepEqual(ok(await b.c.from('community_memberships').select('*')),[]);
 assert.ok((await b.c.from('community_memberships').insert({user_id:a.id,node_id:'lemuria'})).error);
 assert.ok((await b.c.from('community_memberships').delete().eq('user_id',a.id)).error,'no direct removal of another membership');
 ok(await b.c.rpc('leave_community',{p_node:'lemuria'}));assert.equal((await mine(a.c)).length,1,'leaving affects only the caller');
 console.log('PASS Lemuria join is idempotent, private and cannot be changed by another account or a guest');

 const before=a.session.access_token,refreshed=ok(await a.c.auth.refreshSession()).session;
 assert.equal(refreshed.user.id,a.id);assert.notEqual(refreshed.refresh_token,a.session.refresh_token);assert.equal((await mine(a.c)).length,1);
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+before}}});
 assert.equal((await mine(stale)).length,1,'token valid while its session lives');
 ok(await a.c.auth.signOut());
 assert.deepEqual(await mine(stale),[],'signed-out session reads nothing with an unexpired token');assert.ok((await join(stale)).error);
 assert.ok((await a.c.auth.refreshSession({refresh_token:refreshed.refresh_token})).error,'refresh token ended with the session');
 const again=await login(a.c,a.email);assert.equal(again.user.id,a.id);
 assert.deepEqual(await mine(a.c),[{id:'lemuria',name:'Lemuria',status:'online member'}]);
 console.log('PASS refresh, logout revocation, email recovery and membership after a new sign-in');

 assert.equal(ok(await service.from('roles').select('user_id').eq('user_id',a.id)).length,0,'membership grants no role');
 ok(await a.c.rpc('leave_community',{p_node:'lemuria'}));assert.deepEqual(await mine(a.c),[]);ok(await join(a.c));
 ok(await a.c.rpc('delete_my_account'));users.splice(users.indexOf(a.id),1);
 assert.equal(ok(await service.from('community_memberships').select('user_id').eq('user_id',a.id)).length,0);
 assert.equal(ok(await service.from('nodes').select('id').eq('id','lemuria')).length,1);
 console.log('PASS leave, rejoin and account deletion; community record unaffected');
}finally{for(const id of users)await service.auth.admin.deleteUser(id)}
