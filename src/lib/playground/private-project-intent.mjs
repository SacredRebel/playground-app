// V17 review-only, inert JSON intent parser. Not an authorization check or runtime.
// Trusted caller must supply current account, fresh revision, explicit confirmation and accepted service.
export function parsePrivateProjectIntent(input) {
 const fields={
  listProjects:[],getProject:['projectId'],listTasks:['projectId','after'],listLogs:['projectId','after'],getTaskLink:['taskId'],getProgress:['projectId'],
  createProject:['title','description'],editProject:['projectId','expected','title','description'],
  createTask:['projectId','title','description'],editTask:['projectId','taskId','expected','title','description'],appendLog:['projectId','taskId','body']
 };
 const optional=new Set(['description','after']);
 const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
 const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
 const str=(x,max,min)=>typeof x==='string'&&Array.from(x).length<=max&&x.trim().length>=min&&!x.includes('\0');
 const invalid=()=>({kind:'invalid'});
 if(!plain(input)||Object.keys(input).length!==2||!Object.hasOwn(input,'operation')||!Object.hasOwn(input,'args')||typeof input.operation!=='string'||!Object.hasOwn(fields,input.operation)||!plain(input.args))return invalid();
 const op=input.operation, keys=fields[op], args=input.args;
 if(Object.keys(args).some(k=>!keys.includes(k))||keys.some(k=>!Object.hasOwn(args,k)&&!optional.has(k)&&!(op==='appendLog'&&k==='taskId')))return invalid();
 const normalized={};
 for(const k of keys){
  if(!Object.hasOwn(args,k))continue;
  const v=args[k];
  if(k==='expected'){if(!Number.isInteger(v)||v<0||v>2147483647)return invalid();}
  else if(k==='title'){if(!str(v,op.endsWith('Project')?120:160,1))return invalid();}
  else if(k==='description'){if(!str(v,4000,0))return invalid();}
  else if(k==='body'){if(!str(v,4000,1))return invalid();}
  else if(!(op==='appendLog'&&k==='taskId'&&v===null)&&!uuid(v))return invalid();
  normalized[k]=uuid(v)&&['projectId','taskId','after'].includes(k)?v.toLowerCase():v;
 }
 const write=['createProject','editProject','createTask','editTask','appendLog'].includes(op);
 const needs116=['getProject','listTasks','listLogs','getTaskLink'].includes(op);
 return Object.freeze({kind:'proposal',operation:op,args:Object.freeze(normalized),requiresUserConfirmation:write,requiresAcceptedRecoveryReads:needs116});
}
