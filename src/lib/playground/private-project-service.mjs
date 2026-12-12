// Private project operations over the accepted B-10 authority. No graph, collaboration, or XP writes.
// The transport must bind each request to the captured existing session token, not mutable global auth.
export function createPrivateProjectService({session,request,expectedSession}){
 const state=(kind,reason)=>({kind,...(reason?{reason}:{})});
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
 const rev=v=>Number.isInteger(v)&&v>=-1&&v<=2147483647;
 const str=(v,max,min=0)=>typeof v==='string'&&Array.from(v).length<=max&&v.trim().length>=min&&!v.includes('\0');
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const same=(a,b)=>a&&b&&a.userId===b.userId&&a.token===b.token;
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 const timestamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
 const times=x=>timestamp(x.created_at)&&timestamp(x.updated_at)&&(x.archived_at===null||timestamp(x.archived_at));
 const project=(x,id,uid)=>obj(x)&&uuid(x.id)&&(!id||x.id===id)&&x.owner_id===uid&&str(x.title,120,1)&&str(x.description,4000)&&count(x.revision)&&times(x);
 const task=(x,id,p)=>obj(x)&&x.id===id&&x.project_id===p&&str(x.title,160,1)&&str(x.description,4000)&&count(x.revision)&&times(x);
 const progress=x=>obj(x)&&['taskCount','linkedCount','verifiedCount','verifiedXp'].every(k=>count(x[k]))&&x.verifiedCount<=x.linkedCount&&x.linkedCount<=x.taskCount;
 function failure(r){
  if(r.status===401||r.status===403||r.code==='42501')return state('permission-denied','Sign in or check access.');
  if(r.status===409||r.code==='23505'||r.code==='40001'||r.code==='P0001'&&/conflict|immutable|already associated/i.test(r.message??''))return state('conflict','Reload the saved record before retrying.');
  if(r.code==='P0001'&&/unavailable|owner|required|archived/i.test(r.message??''))return state('permission-denied','This operation is not available.');
  if(r.status===400||r.code==='23514')return state('recovery','Check the input and reload before retrying.');
  return state('recovery','Service unavailable. Reload before retrying; a write may already have completed.');
 }
 async function run(valid,method,path,body,decode,empty=false){
  if(!valid)return state('recovery','Invalid request.');
  try{
   const before=await session();
   if(expectedSession&&!same(expectedSession,before))return state('permission-denied','Session changed. Reload.');
   if(!before||!uuid(before.userId)||typeof before.token!=='string'||!before.token)return state('permission-denied','Sign in first.');
   const r=await request({method,path,body,token:before.token});
   if(!same(before,await session()))return state('permission-denied','Session changed. Reload.');
   if(!r.ok)return failure(r);
   if(empty&&(r.data===null||Array.isArray(r.data)&&r.data.length===0))return state('empty');
   if(!decode(r.data,before.userId))return state('recovery','Unexpected response. Reload before retrying.');
   return {kind:'success',data:r.data};
  }catch{return state('recovery','Service unavailable. Reload before retrying; a write may already have completed.');}
 }
 const rpc=(valid,name,body,decode,empty=false)=>run(valid,'POST','rpc/'+name,body,decode,empty);
 // Reads only accepted owner-private tables. UUID keyset cursors are stable across edits.
 // Missing and foreign records deliberately have the same empty result under RLS.
 const cursor=v=>v===undefined||uuid(v);
 const filterCursor=v=>v===undefined?'':'&id=gt.'+v.toLowerCase();
 const bounded=(rows,decode,after)=>Array.isArray(rows)&&rows.length<=50&&rows.every((x,i)=>decode(x)&&uuid(x.id)&&(i===0?(after===undefined||x.id>after.toLowerCase()):x.id>rows[i-1].id));
 const log=(x,p)=>obj(x)&&uuid(x.id)&&x.project_id===p&&(x.task_id===null||uuid(x.task_id))&&str(x.body,4000,1)&&timestamp(x.created_at);
 async function read(valid,path,decode,single=false){
  const r=await run(valid,'GET',path,undefined,decode);
  if(r.kind!=='success')return r;
  if(r.data.length===0)return state('empty');
  return single?{kind:'success',data:r.data[0]}:r;
 }
 return Object.freeze({
  listProjects(offset=0){return run(Number.isSafeInteger(offset)&&offset>=0&&offset<=1000000,'GET','project_records_v1?select=id,owner_id,title,description,revision,archived_at,created_at,updated_at&order=updated_at.desc,id.asc&limit=50&offset='+offset,undefined,(x,u)=>Array.isArray(x)&&x.length<=50&&x.every(p=>project(p,null,u)),true)},
  getProject(projectId){const p=uuid(projectId)?projectId.toLowerCase():'';return read(uuid(projectId),'project_records_v1?select=id,owner_id,title,description,revision,archived_at,created_at,updated_at&id=eq.'+p+'&limit=2',(x,u)=>Array.isArray(x)&&x.length<=1&&x.every(row=>project(row,p,u)),true)},
  listTasks(projectId,after){const p=uuid(projectId)?projectId.toLowerCase():'';const c=cursor(after)?filterCursor(after):'';return read(uuid(projectId)&&cursor(after),'project_tasks_v1?select=id,project_id,title,description,revision,archived_at,created_at,updated_at&project_id=eq.'+p+'&order=id.asc&limit=50'+c,x=>bounded(x,row=>obj(row)&&uuid(row.id)&&task(row,row.id,p),after))},
  listLogs(projectId,after){const p=uuid(projectId)?projectId.toLowerCase():'';const c=cursor(after)?filterCursor(after):'';return read(uuid(projectId)&&cursor(after),'project_logs_v1?select=id,project_id,task_id,body,created_at&project_id=eq.'+p+'&order=id.asc&limit=50'+c,x=>bounded(x,row=>log(row,p),after))},
  getTaskLink(taskId){const t=uuid(taskId)?taskId.toLowerCase():'';return read(uuid(taskId),'project_task_links_v1?select=task_id,instance_id,linked_at&task_id=eq.'+t+'&limit=2',x=>Array.isArray(x)&&x.length<=1&&x.every(row=>obj(row)&&row.task_id===t&&uuid(row.instance_id)&&timestamp(row.linked_at)),true)},
  saveProject({id,expected,title,description='',archive=false}){return rpc(uuid(id)&&rev(expected)&&str(title,120,1)&&str(description,4000)&&typeof archive==='boolean','save_project_v1',{p_id:id,p_expected:expected,p_title:title,p_description:description,p_archive:archive},(x,u)=>project(x,id,u))},
  saveTask({projectId,id,expected,title,description='',archive=false}){return rpc(uuid(projectId)&&uuid(id)&&rev(expected)&&str(title,160,1)&&str(description,4000)&&typeof archive==='boolean','save_project_task_v1',{p_project:projectId,p_id:id,p_expected:expected,p_title:title,p_description:description,p_archive:archive},x=>task(x,id,projectId))},
  linkMission({projectId,taskId,instanceId}){return rpc([projectId,taskId,instanceId].every(uuid),'link_project_task_v1',{p_project:projectId,p_task:taskId,p_instance:instanceId},x=>obj(x)&&x.task_id===taskId&&x.instance_id===instanceId&&timestamp(x.linked_at))},
  appendLog({projectId,taskId=null,id,body}){return rpc(uuid(projectId)&&(taskId===null||uuid(taskId))&&uuid(id)&&str(body,4000,1),'append_project_log_v1',{p_project:projectId,p_task:taskId,p_id:id,p_body:body},x=>obj(x)&&x.id===id&&x.project_id===projectId&&x.task_id===taskId&&x.body===body&&timestamp(x.created_at))},
  getProgress(projectId){return rpc(uuid(projectId),'project_progress_v1',{p_project:projectId},progress,true)}
 });
}
