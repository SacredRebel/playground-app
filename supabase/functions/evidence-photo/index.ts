import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
import jpeg from 'npm:jpeg-js@0.4.4';
const MAX=2*1024*1024,BUCKET='playground-evidence';
const origins=new Set(['http://localhost:8080','http://127.0.0.1:8080','http://127.0.0.1:4173','http://localhost:4173','https://app.lemuria.life','https://playground.lemuria.life',...(Deno.env.get('PLAYGROUND_ALLOWED_ORIGINS')||'').split(',').filter(Boolean)]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
Deno.serve(async req=>{
 const origin=req.headers.get('origin');const headers:Record<string,string>={'content-type':'application/json','cache-control':'no-store','vary':'Origin','access-control-allow-headers':'authorization,apikey,x-client-info,content-type,x-instance-id,x-revision','access-control-allow-methods':'POST,OPTIONS'};
 if(origin&&origins.has(origin))headers['access-control-allow-origin']=origin;
 const out=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!origins.has(origin))return out(403,{error:'Origin denied'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return out(405,{error:'Method denied'});
 const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1],instance=req.headers.get('x-instance-id')||'',revRaw=req.headers.get('x-revision')||'';
 if(!token||!uuid.test(instance)||!/^\d{1,8}$/.test(revRaw))return out(400,{error:'Valid session and evidence revision required'});
 const revision=Number(revRaw),url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!,secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
 const caller=createClient(url,anon,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
 const user=await caller.auth.getUser(token);if(user.error||!user.data.user)return out(401,{error:'Session denied'});
 const ticket=await caller.rpc('photo_ticket',{p_instance:instance,p_revision:revision});if(ticket.error||!ticket.data)return out(403,{error:'Stage authorized text evidence first'});
 let sessionId:string;
 try{const b=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');sessionId=JSON.parse(atob(b.padEnd(Math.ceil(b.length/4)*4,'='))).session_id;if(!uuid.test(sessionId))throw Error()}catch{return out(401,{error:'Session denied'})}
 if(req.headers.get('content-type')?.split(';')[0]!=='image/jpeg')return out(415,{error:'JPEG photos only'});
 if(Number(req.headers.get('content-length')||0)>MAX)return out(413,{error:'Image exceeds 2 MB'});
 let path:string|null=null;
 try{
  const reader=req.body?.getReader();if(!reader)return out(400,{error:'Empty photo'});const chunks:Uint8Array[]=[];let length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>MAX){await reader.cancel();return out(413,{error:'Image exceeds 2 MB'})}chunks.push(value)}
  const raw=new Uint8Array(length);let offset=0;for(const c of chunks){raw.set(c,offset);offset+=c.length}
  if(raw.length<4||raw[0]!==255||raw[1]!==216)return out(415,{error:'Invalid JPEG'});
  let clean:Uint8Array;try{const decoded=jpeg.decode(raw,{useTArray:true,formatAsRGBA:true,maxResolutionInMP:4,maxMemoryUsageInMB:48,tolerantDecoding:false});if(decoded.width*decoded.height>4000000)throw Error();clean=new Uint8Array(jpeg.encode({data:decoded.data,width:decoded.width,height:decoded.height},78).data);if(clean.length>MAX)throw Error()}catch{return out(422,{error:'Invalid or oversized JPEG; use a photo of at most 4 megapixels'})}
  // Decode/re-encode pixels only; original EXIF/GPS/filename are never stored.
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',clean))).map(b=>b.toString(16).padStart(2,'0')).join('');
  path=crypto.randomUUID()+'.jpg';
  const uploaded=await admin.storage.from(BUCKET).upload(path,clean,{contentType:'image/jpeg',cacheControl:'0',upsert:false});if(uploaded.error){path=null;return out(503,{error:'Private storage unavailable'})}
  const attached=await admin.rpc('attach_photo',{p_user:user.data.user.id,p_session:sessionId,p_instance:instance,p_revision:revision,p_evidence:ticket.data,p_path:path,p_digest:digest,p_size:clean.length});
  if(attached.error){await admin.storage.from(BUCKET).remove([path]);path=null;return out(409,{error:'Photo attachment denied; retry the same authorized revision'})}
  if(attached.data.objectPath!==path)await admin.storage.from(BUCKET).remove([path]);path=null;
  return out(200,{sha256:attached.data.sha256});
 }catch{if(path)await admin.storage.from(BUCKET).remove([path]);return out(500,{error:'Photo processing failed'})}
});
