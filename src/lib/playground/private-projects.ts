import {backend} from './client';
import {runtimeConfig} from '../flags';
import {createPrivateProjectService,type Request,type Response} from './private-project-service.mjs';

// Uses the same Auth session and configured Playground public endpoint; no separate identity or key.
// Bind the bearer to the operation, so an account switch cannot send a queued create as another user.
async function request(input:Request):Promise<Response>{
 const config=runtimeConfig.backend;
 if(!config)return {ok:false,status:503};
 const response=await fetch(config.url.replace(/\/$/,'')+'/rest/v1/'+input.path,{
  method:input.method,credentials:'omit',cache:'no-store',redirect:'error',
  headers:{apikey:config.publicKey,Authorization:'Bearer '+input.token,Accept:'application/json','Content-Type':'application/json'},
  ...(input.method==='POST'?{body:JSON.stringify(input.body)}:{})
 });
 let data:unknown;
 try{data=await response.json()}catch{if(!response.ok)return {ok:false,status:response.status};throw Error('Invalid service response')}
 const errorBody=data&&typeof data==='object'?data as Record<string,unknown>:{};
 if(!response.ok)return {ok:false,status:response.status,code:typeof errorBody.code==='string'?errorBody.code:undefined,message:typeof errorBody.message==='string'?errorBody.message:undefined};
 return {ok:true,data};
}
export const privateProjectsForSession=(expectedSession:{userId:string;token:string})=>createPrivateProjectService({
 expectedSession,
 session:async()=>{
  if(!backend)return null;
  const {data,error}=await backend.auth.getSession();
  if(error||!data.session)return null;
  return {userId:data.session.user.id,token:data.session.access_token};
 },request
});
