export type SocialSession={user:{id:string};access_token:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Scope keys only isolate mounted UI. JWT claims here are not authentication or authorization.
export function socialSessionScope(session:SocialSession|null):string|null{
 if(!session)return 'guest';
 try{
  const parts=session.access_token.split('.');
  if(parts.length!==3||!uuid.test(session.user.id))return null;
  const claims=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(claims.sub!==session.user.id||typeof claims.session_id!=='string'||!uuid.test(claims.session_id))return null;
  return session.user.id+':'+claims.session_id;
 }catch{return null;}
}
function sameSession(expected:SocialSession|null,current:SocialSession|null){
 return expected===null?current===null:current!==null&&expected.user.id===current.user.id&&expected.access_token===current.access_token;
}
function checkSignal(signal:AbortSignal){if(signal.aborted)throw Error('Social request cancelled');}
function wait<T>(promise:Promise<T>,signal:AbortSignal):Promise<T>{
 return new Promise((resolve,reject)=>{
  const abort=()=>{signal.removeEventListener('abort',abort);reject(Error('Social request cancelled'));};
  signal.addEventListener('abort',abort,{once:true});
  promise.then(value=>{signal.removeEventListener('abort',abort);resolve(value);},error=>{signal.removeEventListener('abort',abort);reject(error);});
  if(signal.aborted)abort();
 });
}
// Bind the actual bearer to the operation, then reject responses after a session change.
export async function runBoundSocialRequest<T>(
 expected:SocialSession|null,readSession:()=>Promise<SocialSession|null>,
 request:(token:string|null,signal:AbortSignal)=>Promise<T>,signal:AbortSignal
):Promise<T>{
 if(socialSessionScope(expected)===null)throw Error('Social session unavailable');
 checkSignal(signal);
 const before=await wait(readSession(),signal);
 checkSignal(signal);
 if(!sameSession(expected,before))throw Error('Social session changed');
 const result=await wait(request(expected?.access_token??null,signal),signal);
 checkSignal(signal);
 const after=await wait(readSession(),signal);
 checkSignal(signal);
 if(!sameSession(expected,after))throw Error('Social session changed');
 return result;
}
