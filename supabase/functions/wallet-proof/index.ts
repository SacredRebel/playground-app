import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
import {readDevnetHoldings} from '../_shared/devnet-holdings.mjs';
const origins=new Set(['http://localhost:8080','http://127.0.0.1:8080','https://app.lemuria.life','https://playground.lemuria.life',...(Deno.env.get('PLAYGROUND_ALLOWED_ORIGINS')||'').split(',').filter(Boolean)]);
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function decode(s:string){if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s))throw Error();let n=0n;for(const c of s)n=n*58n+BigInt(alphabet.indexOf(c));const a:number[]=[];while(n){a.unshift(Number(n&255n));n>>=8n}for(const c of s){if(c!=='1')break;a.unshift(0)}if(a.length!==32)throw Error();return new Uint8Array(a)}
const message=(c:{id:string;address:string;origin:string;expiresAt:string})=>['Playground devnet account link — no transaction','Address: '+c.address,'Origin: '+c.origin,'Nonce: '+c.id,'Expires: '+c.expiresAt].join('\n');
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'',headers={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':origins.has(origin)?origin:'null','access-control-allow-headers':'authorization,apikey,x-client-info,content-type','access-control-allow-methods':'POST,OPTIONS','vary':'Origin'};const out=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(!origins.has(origin))return out(403,{error:'Origin denied'});if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return out(405,{error:'Method denied'});
 try{
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return out(401,{error:'Session required'});
  const url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!,secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const caller=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}}),admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const u=await caller.auth.getUser(token);if(u.error||!u.data.user)return out(401,{error:'Session denied'});
  const b=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'),session=JSON.parse(atob(b.padEnd(Math.ceil(b.length/4)*4,'='))).session_id;
  const reader=req.body?.getReader();if(!reader)return out(400,{error:'Invalid request'});let raw='',size=0;const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return out(413,{error:'Request too large'})}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();const body=JSON.parse(raw);
  // The ledger action accepts only paging controls; the linked address is server-owned.
  // Use the caller JWT and existing RLS, never the service role for ledger reads.
  if(body?.action==='ledger'){
   if(!Object.keys(body).every(k=>['action','p_limit','p_before_at','p_before_key'].includes(k)))return out(400,{error:'Invalid ledger request'});
   const own=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:'Bearer '+token}}});
   const {action,...query}=body;
   const ledger=await own.rpc('community_ledger_v1',query);
   if(ledger.error||!ledger.data)return out(403,{error:'Ledger unavailable'});
   const data=ledger.data;
   if(data.wallet.status!=='linked')return out(200,data);
   const address=data.wallet.address;decode(address);
   const mint=Deno.env.get('PLAYGROUND_DEVNET_MINT')||'';
   if(mint)decode(mint);
   const holdings=await readDevnetHoldings(address,mint);
   // Revalidate the current active session and exact wallet link after network I/O.
   const link=await own.from('wallet_links').select('address,verified_at').maybeSingle();
   if(link.error||!link.data||link.data.address!==address||Date.parse(link.data.verified_at)!==Date.parse(data.wallet.verifiedAt))return out(409,{error:'Wallet link unavailable'});
   const states=[holdings.sol.status,holdings.token.status].filter(s=>s!=='not_configured');
   return out(200,{...data,wallet:{...data.wallet,holdingsStatus:states.every(s=>s==='read')?'read':states.some(s=>s==='read')?'partial':'unavailable',holdings}});
  }
  const user=u.data.user.id,address=String(body.address||''),key=decode(address);
  if(body.action==='challenge'){const r=await admin.rpc('new_wallet_challenge',{p_user:user,p_session:session,p_address:address,p_origin:origin});if(r.error)return out(409,{error:'Challenge unavailable'});return out(200,{id:r.data.id,message:message(r.data)})}
  if(body.action!=='confirm'||typeof body.id!=='string'||!/^[0-9a-f-]{36}$/i.test(body.id)||typeof body.signature!=='string'||body.signature.length>100)return out(400,{error:'Invalid proof'});
  const r=await admin.from('wallet_challenges').select('id,address,origin,expires_at,used').eq('id',body.id).eq('user_id',user).eq('session_id',session).maybeSingle();const c=r.data;if(r.error||!c||c.used||c.address!==address||c.origin!==origin||Date.parse(c.expires_at)<=Date.now())return out(409,{error:'Challenge unavailable'});
  const sig=Uint8Array.from(atob(body.signature),x=>x.charCodeAt(0));if(sig.length!==64)return out(400,{error:'Invalid signature'});
  const publicKey=await crypto.subtle.importKey('raw',key,{name:'Ed25519'},false,['verify']);const valid=await crypto.subtle.verify({name:'Ed25519'},publicKey,sig,new TextEncoder().encode(message({id:c.id,address,origin,expiresAt:new Date(c.expires_at).toISOString()})));if(!valid)return out(403,{error:'Signature denied'});
  const linked=await admin.rpc('confirm_wallet',{p_user:user,p_session:session,p_id:c.id,p_address:address,p_origin:origin});if(linked.error)return out(409,{error:'Link denied'});return out(200,{linked:true});
 }catch{return out(400,{error:'Invalid or unavailable proof'})}
});
