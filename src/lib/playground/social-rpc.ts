import {backend} from './client';
import {runtimeConfig} from '../flags';
import {runBoundSocialRequest,type SocialSession} from './social-session';

type SocialRpc='playground_connect_action'|'community_events';
// Same configured Playground project and existing Auth. No alternate account or database.
export async function callSocialRpc(owner:SocialSession|null,name:SocialRpc,payload:Record<string,unknown>,signal:AbortSignal):Promise<unknown>{
 const client=backend,config=runtimeConfig.backend;
 if(!client||!config)throw Error('Social service unavailable');
 return runBoundSocialRequest(owner,async()=>{
  const {data,error}=await client.auth.getSession();
  if(error)throw Error('Social session unavailable');
  return data.session;
 },async(token,requestSignal)=>{
  const response=await fetch(config.url.replace(/\/$/,'')+'/rest/v1/rpc/'+name,{
   method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:requestSignal,
   headers:{apikey:config.publicKey,Authorization:'Bearer '+(token??config.publicKey),Accept:'application/json','Content-Type':'application/json'},
   body:JSON.stringify(payload)
  });
  if(!response.ok)throw Error('Social service unavailable');
  return response.json();
 },signal);
}
