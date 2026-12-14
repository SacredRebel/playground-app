// V17 review-only command preparation. No network, auth, runtime or database authority.
import {parsePrivateProjectIntent} from './private-project-intent.mjs';
export function preparePrivateProjectWrite(input, ctx) {
 const fail=()=>({kind:'unavailable'});
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
 const revision=v=>Number.isInteger(v)&&v>=0&&v<=2147483647;
 const validText=(v,max)=>typeof v==='string'&&Array.from(v).length<=max&&!v.includes('\0');
 const q=parsePrivateProjectIntent(input);
 if(q.kind!=='proposal'||!q.requiresUserConfirmation||!ctx||!uuid(ctx.userId)||typeof ctx.sessionEpoch!=='string'||!ctx.sessionEpoch||ctx.sessionEpoch.length>128||!Number.isSafeInteger(ctx.now)||ctx.now<0||ctx.now>Number.MAX_SAFE_INTEGER-120000)return fail();
 const a=q.args, op=q.operation, p=ctx.project, t=ctx.task;
 const validProject=p&&uuid(p.id)&&p.id===a.projectId&&p.owner_id===ctx.userId&&p.archived_at===null&&revision(p.revision)&&validText(p.description,4000);
 const validTask=validProject&&t&&uuid(t.id)&&t.id===a.taskId&&t.project_id===p.id&&t.archived_at===null&&revision(t.revision)&&validText(t.description,4000);
 if(op!=='createProject'&&!validProject)return fail();
 if((op==='editTask'||op==='appendLog'&&a.taskId!=null)&&!validTask)return fail();
 const isNew=['createProject','createTask','appendLog'].includes(op);
 if(isNew&&!uuid(ctx.newId))return fail();
 let method,args;
 switch(op){
  case 'createProject':method='saveProject';args={id:ctx.newId,expected:-1,title:a.title,description:a.description??'',archive:false};break;
  case 'editProject':if(a.expected!==p.revision)return fail();method='saveProject';args={id:p.id,expected:p.revision,title:a.title,description:a.description??p.description,archive:false};break;
  case 'createTask':method='saveTask';args={projectId:p.id,id:ctx.newId,expected:-1,title:a.title,description:a.description??'',archive:false};break;
  case 'editTask':if(a.expected!==t.revision)return fail();method='saveTask';args={projectId:p.id,id:t.id,expected:t.revision,title:a.title,description:a.description??t.description,archive:false};break;
  case 'appendLog':method='appendLog';args={projectId:p.id,taskId:a.taskId??null,id:ctx.newId,body:a.body};break;
  default:return fail();
 }
 const command=Object.freeze({method,args:Object.freeze(args)});
 const scope=Object.freeze({userId:ctx.userId,sessionEpoch:ctx.sessionEpoch,projectRevision:op==='createProject'?null:p.revision,taskRevision:validTask?t.revision:null});
 return Object.freeze({kind:'prepared',command,scope,expiresAt:ctx.now+120000});
}
export function bindPrivateProjectConfirmation(input,ctx){
 const proposal=preparePrivateProjectWrite(input,ctx);
 if(proposal.kind!=='prepared')return proposal;
 // Snapshot validated JSON primitives; never retain mutable model objects.
 const snapshot=JSON.parse(JSON.stringify(input));
 let used=false;
 return Object.freeze({kind:'awaiting-user',command:proposal.command,expiresAt:proposal.expiresAt,
  cancel(){used=true;},
  takeAfterUserConfirmation(current){
   if(used)return {kind:'unavailable'};
   used=true;
   if(!current||!Number.isSafeInteger(current.now)||current.now<proposal.expiresAt-120000||current.now>=proposal.expiresAt)return {kind:'unavailable'};
   const next=preparePrivateProjectWrite(snapshot,current);
   if(next.kind!=='prepared'||JSON.stringify(next.scope)!==JSON.stringify(proposal.scope)||JSON.stringify(next.command)!==JSON.stringify(proposal.command))return {kind:'unavailable'};
   return Object.freeze({kind:'ready',command:proposal.command});
  }
 });
}
