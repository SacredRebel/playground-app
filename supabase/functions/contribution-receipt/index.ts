import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
import {DEVNET_RPC,commitmentOf,findReceipt,issueMemo,loadIssuer,newSalt} from '../_shared/contribution-receipt.mjs';
// Off until PLAYGROUND_RECEIPT_ISSUER_PKCS8 is set. Signs receipts only: this key never holds or moves funds.
const env=(k:string)=>Deno.env.get(k)?.trim()||'';
const origins=new Set(['http://localhost:8080','http://127.0.0.1:8080','https://app.lemuria.life','https://playground.lemuria.life',...env('PLAYGROUND_ALLOWED_ORIGINS').split(',').filter(Boolean)]);
const network=env('PLAYGROUND_RECEIPT_NETWORK')||'devnet',rpcUrl=env('PLAYGROUND_SOLANA_RPC')||DEVNET_RPC;
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'',headers={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':origins.has(origin)?origin:'null','access-control-allow-headers':'authorization,apikey,x-client-info,content-type','access-control-allow-methods':'POST,OPTIONS','vary':'Origin'};
 const out=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(!origins.has(origin))return out(403,{error:'Origin denied'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return out(405,{error:'Method denied'});
 try{
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return out(401,{error:'Session required'});
  const url=env('SUPABASE_URL'),anon=env('SUPABASE_ANON_KEY'),opts={auth:{persistSession:false,autoRefreshToken:false}};
  // Reads use the caller's own token and row security. The service role only calls the two receipt functions.
  const own=createClient(url,anon,{...opts,global:{headers:{Authorization:'Bearer '+token}}}),admin=createClient(url,env('SUPABASE_SERVICE_ROLE_KEY'),opts);
  const u=await own.auth.getUser(token);if(u.error||!u.data.user)return out(401,{error:'Session denied'});
  const user=u.data.user.id,part=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'),session=JSON.parse(atob(part.padEnd(Math.ceil(part.length/4)*4,'='))).session_id;
  const raw=await req.text();if(raw.length>2048)return out(413,{error:'Request too large'});
  const body=JSON.parse(raw),pkcs8=env('PLAYGROUND_RECEIPT_ISSUER_PKCS8');
  if(!pkcs8)return out(200,{enabled:false});
  const issuer=await loadIssuer(pkcs8);
  const link=await own.from('wallet_links').select('address').maybeSingle();if(link.error)return out(403,{error:'Wallet link unavailable'});
  const address=link.data?.address??null;
  if(body.action==='list'){
   const [c,r]=await Promise.all([
    own.from('verified_contributions').select('instance_id,mission_id,version,xp_award,evidence_digest,verified_at,missions(title)').order('verified_at',{ascending:false}).limit(100),
    own.from('contribution_receipts').select('*').limit(1000)]);
   if(c.error||r.error)return out(403,{error:'Receipts unavailable'});
   const by=new Map(r.data.map(x=>[x.instance_id,x]));
   return out(200,{enabled:true,network,issuer:issuer.address,address,items:c.data.map(x=>({instanceId:x.instance_id,missionId:x.mission_id,title:(x.missions as {title?:string}|null)?.title??x.mission_id,version:x.version,xp:x.xp_award,evidenceDigest:x.evidence_digest,verifiedAt:x.verified_at,receipt:by.get(x.instance_id)??null}))});
  }
  if(typeof body.instanceId!=='string'||!uuid.test(body.instanceId))return out(400,{error:'Invalid request'});
  if(body.action==='prepare'){
   if(!address)return out(409,{error:'Link a wallet first'});
   const c=await own.from('verified_contributions').select('mission_id,version,xp_award,evidence_digest,verified_at').eq('instance_id',body.instanceId).maybeSingle();
   if(c.error||!c.data)return out(404,{error:'Verified contribution required'});
   const salt=newSalt(),commitment=await commitmentOf({network,address,missionId:c.data.mission_id,version:c.data.version,xp:c.data.xp_award,evidenceDigest:c.data.evidence_digest,verifiedAt:c.data.verified_at,salt});
   const r=await admin.rpc('prepare_contribution_receipt',{p_user:user,p_session:session,p_instance:body.instanceId,p_address:address,p_network:network,p_salt:salt,p_commitment:commitment,p_issuer:issuer.address,p_memo:await issueMemo(issuer,network,address,commitment)});
   return r.error?out(409,{error:'Receipt could not be prepared'}):out(200,{receipt:r.data});
  }
  if(body.action==='confirm'){
   if(body.signature!==undefined&&typeof body.signature!=='string')return out(400,{error:'Invalid request'});
   const r=await own.from('contribution_receipts').select('*').eq('instance_id',body.instanceId).maybeSingle();
   if(r.error||!r.data)return out(404,{error:'Receipt not prepared'});
   if(r.data.state==='finalized')return out(200,{receipt:r.data});
   let found;try{found=await findReceipt({url:rpcUrl,network:r.data.network,address:r.data.address,memo:r.data.memo,signature:body.signature})}
   catch(e){const m=e instanceof Error?e.message:'';return /^(Solana RPC unavailable|Wrong Solana network)$/.test(m)?out(503,{error:m}):/timed? ?out|abort/i.test(m)?out(503,{error:'Solana RPC unavailable'}):out(422,{error:m||'Not a valid receipt'})}
   if(!found)return out(202,{receipt:r.data,pending:true});
   const f=await admin.rpc('finalize_contribution_receipt',{p_user:user,p_instance:body.instanceId,p_commitment:r.data.commitment,p_signature:found.signature,p_slot:found.slot,p_block_time:found.blockTime});
   return f.error?out(409,{error:'Receipt could not be recorded'}):out(200,{receipt:f.data});
  }
  return out(400,{error:'Invalid request'});
 }catch{return out(400,{error:'Invalid or unavailable request'})}
});
