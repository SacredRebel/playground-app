// No secrets, member data, or database identifiers in responses.
export function makeHealthHandler(env=process.env,request=fetch){return async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.status(405).json({error:'Method not allowed'});return}
 const url=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_ANON_KEY;
 let backend='not-configured';let status=503;
 if(url&&key){try{const u=new URL(url);if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.username||u.password||u.search||u.hash||u.port||u.pathname!=='/')throw Error();if(!key.startsWith('sb_publishable_')&&JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role!=='anon')throw Error();
 const r=await request(u.origin+'/rest/v1/rpc/public_impact',{method:'POST',headers:{apikey:key,...(key.startsWith('sb_publishable_')?{}:{Authorization:'Bearer '+key}),'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error();const v=await r.json();const count=n=>n===null||(Number.isSafeInteger(n)&&n>=10);if(!v||!count(v.verifiedContributions)||!count(v.distinctContributors))throw Error();backend='reachable';status=200;
 }catch{backend='unavailable'}}
 res.status(status).json({status:status===200?'public-backend-reachable':'degraded',schemaVersion:1,backend,finance:'disabled',scope:'public-read-only'});
}}
export default makeHealthHandler();
