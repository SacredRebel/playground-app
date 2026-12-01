// Public-only Vercel endpoint. Never use a service role or caller credentials.
const allowed=new Set(['https://lemuria.life','https://www.lemuria.life']);
export function makePublicHandler(env=process.env,request=fetch){return async function handler(req,res){
 const origin=req.headers.origin;if(origin&&allowed.has(origin))res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Vary','Origin');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
 if(req.method!=='GET'){res.status(405).json({error:'Method not allowed'});return}
 if(origin&&!allowed.has(origin)){res.status(403).json({error:'Origin denied'});return}
 const url=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_ANON_KEY;
 if(!url||!key||(!key.startsWith('sb_publishable_')&&!isAnon(key))){res.status(503).json({error:'Public catalog unavailable'});return}
 try{const host=new URL(url);if(host.protocol!=='https:'||!host.hostname.endsWith('.supabase.co'))throw Error('Invalid public project URL');
 const rpc=async(name,body={})=>{const r=await request(host.origin+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,...(key.startsWith('sb_publishable_')?{}:{Authorization:'Bearer '+key}),'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('RPC unavailable');return r.json()};
 const [catalog,stats,nodes]=await Promise.all([rpc('list_missions',{p_filters:{limit:6}}),rpc('public_impact'),rpc('public_nodes')]);
 const missions=catalog.items.filter(m=>m.status==='published').map(m=>({id:m.id,version:m.version,title:m.title,category:m.category,expectedMinutes:m.expectedMinutes,status:'published'}));
 const valid=n=>Number.isSafeInteger(n)&&n>=10?n:null;
 res.setHeader('Cache-Control','public, max-age=30, s-maxage=60');
 res.status(200).json({schemaVersion:1,mode:'published',missions,verifiedContributions:valid(stats.verifiedContributions),distinctContributors:valid(stats.distinctContributors),weeklyMission:missions.length?missions[Math.floor(Date.now()/604800000)%missions.length]:null,communityCount:Array.isArray(nodes)?nodes.filter(n=>n.status==='verified').length:null});
 }catch{res.status(503).json({error:'Public catalog unavailable'})}
}}
function isAnon(key){try{return JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role==='anon'}catch{return false}}
export default makePublicHandler();
