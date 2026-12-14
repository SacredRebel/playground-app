import {describe,it,expect} from 'vitest';
import {preparePrivateProjectWrite as prepare,bindPrivateProjectConfirmation as bind,type WriteContext} from '../src/lib/playground/private-project-confirmation.mjs';
import {createPrivateProjectService} from '../src/lib/playground/private-project-service.mjs';
const userId='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',p='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',t='cccccccc-cccc-cccc-cccc-cccccccccccc',n='dddddddd-dddd-dddd-dddd-dddddddddddd';
const stamp='2026-12-07T00:00:00Z';
const project={id:p,owner_id:userId,title:'Old',archived_at:null,revision:2,description:'preserve project',created_at:stamp,updated_at:stamp};
const task={id:t,project_id:p,title:'Old task',archived_at:null,revision:3,description:'preserve task',created_at:stamp,updated_at:stamp};
const ctx:WriteContext={userId,sessionEpoch:'login-1',now:1000,newId:n,project,task};
const edit={operation:'editProject',args:{projectId:p,expected:2,title:'Garden'}};
const editTask={operation:'editTask',args:{projectId:p,taskId:t,expected:3,title:'Soil'}};
describe('V17 project write confirmation preparation',()=>{
 it('preserves omitted fields and binds the trusted revision',()=>{
  expect(prepare(edit,ctx)).toMatchObject({kind:'prepared',command:{method:'saveProject',args:{id:p,expected:2,title:'Garden',description:'preserve project',archive:false}}});
  expect(prepare(editTask,ctx)).toMatchObject({command:{method:'saveTask',args:{description:'preserve task',expected:3}}});
  expect(prepare({...edit,args:{...edit.args,description:''}},ctx)).toMatchObject({command:{args:{description:''}}});
 });
 it('uses stable app-generated identifiers and exact log text',()=>{
  expect(prepare({operation:'createProject',args:{title:'new'}},ctx)).toMatchObject({command:{args:{id:n,expected:-1}}});
  expect(prepare({operation:'createTask',args:{projectId:p,title:'new'}},ctx)).toMatchObject({command:{args:{id:n,projectId:p,expected:-1}}});
  expect(prepare({operation:'appendLog',args:{projectId:p,body:' exact '}},ctx)).toMatchObject({command:{args:{id:n,taskId:null,body:' exact '}}});
 });
 const denied:[unknown,WriteContext][]=[
 [edit,{...ctx,userId:n}],[edit,{...ctx,project:{...project,archived_at:stamp}}],
 [edit,{...ctx,project:{...project,revision:3}}],[editTask,{...ctx,task:{...task,project_id:n}}],
 [editTask,{...ctx,task:{...task,archived_at:stamp}}],[{operation:'getProgress',args:{projectId:p}},ctx],
 [{operation:'awardXp',args:{}},ctx],[{operation:'createProject',args:{title:'new'}},{...ctx,newId:'bad'}],
 [edit,{...ctx,sessionEpoch:''}],[edit,{...ctx,now:NaN}],[edit,{...ctx,project:null}],[editTask,{...ctx,task:null}]
 ];
 denied.forEach(([input,c],i)=>it('rejects unavailable command '+i,()=>expect(prepare(input,c)).toEqual({kind:'unavailable'})));
 it('releases one command once, only on explicit trusted UI call',()=>{
  const b=bind(edit,ctx);if(b.kind!=='awaiting-user')throw Error('not prepared');
  expect(b.takeAfterUserConfirmation({...ctx,now:1001})).toMatchObject({kind:'ready'});
  expect(b.takeAfterUserConfirmation(ctx)).toEqual({kind:'unavailable'});
 });
 const stale:WriteContext[]=[{...ctx,userId:n},{...ctx,sessionEpoch:'login-2'},{...ctx,now:121000},{...ctx,now:999},
 {...ctx,project:{...project,revision:3}},{...ctx,project:{...project,description:'changed'}}];
 stale.forEach((c,i)=>it('invalidates stale confirmation '+i,()=>{
  const b=bind(edit,ctx);if(b.kind!=='awaiting-user')throw Error('not prepared');
  expect(b.takeAfterUserConfirmation(c)).toEqual({kind:'unavailable'});
  expect(b.takeAfterUserConfirmation(ctx)).toEqual({kind:'unavailable'});
 }));
 it('cancels and snapshots the original proposal',()=>{
  const b=bind(edit,ctx);if(b.kind!=='awaiting-user')throw Error('not prepared');
  b.cancel();expect(b.takeAfterUserConfirmation(ctx)).toEqual({kind:'unavailable'});
  const changed={...edit,args:{...edit.args}};const c=bind(changed,ctx);if(c.kind!=='awaiting-user')throw Error('not prepared');
  changed.args.title='Injected';expect(c.takeAfterUserConfirmation(ctx)).toMatchObject({command:{args:{title:'Garden'}}});
 });
 it('rejects a changed app-generated identifier',()=>{
  const b=bind({operation:'createProject',args:{title:'new'}},ctx);if(b.kind!=='awaiting-user')throw Error('not prepared');
  expect(b.takeAfterUserConfirmation({...ctx,newId:t})).toEqual({kind:'unavailable'});
 });
 it('passes exact revision to the accepted service; server conflicts are not retried',async()=>{
  const b=bind(edit,ctx);if(b.kind!=='awaiting-user')throw Error('not prepared');
  const result=b.takeAfterUserConfirmation(ctx);if(result.kind!=='ready'||result.command.method!=='saveProject')throw Error('not ready');
  let requests=0;
  const session={userId,token:'synthetic-session'};
  const api=createPrivateProjectService({expectedSession:session,session:async()=>session,request:async(req)=>{
   requests++;expect(req.path).toBe('rpc/save_project_v1');expect(req.body).toMatchObject({p_id:p,p_expected:2,p_description:'preserve project',p_archive:false});return {ok:false,status:409};
  }});
  expect((await api.saveProject(result.command.args)).kind).toBe('conflict');
  expect(requests).toBe(1);
 });
});
