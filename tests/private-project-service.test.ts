import {describe,it,expect} from 'vitest';
import {createPrivateProjectService,type Request,type Response} from '../src/lib/playground/private-project-service.mjs';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',P='cccccccc-cccc-4ccc-8ccc-cccccccccccc',T='dddddddd-dddd-4ddd-8ddd-dddddddddddd',I='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const row={id:P,owner_id:A,title:'Garden',description:'',revision:0,archived_at:null,created_at:'2026-12-06T00:00:00Z',updated_at:'2026-12-06T00:00:00Z'};
function fixture(response:Response={ok:true,data:row}){
 let auth:{userId:string;token:string}|null={userId:A,token:'a-token'},change:(()=>void)|undefined;
 const calls:Request[]=[];
 const api=createPrivateProjectService({session:async()=>auth,request:async req=>{calls.push(req);change?.();return response}});
 return {api,calls,setAuth:(v:typeof auth)=>{auth=v},onRequest:(v:()=>void)=>{change=v}};
}
describe('private project authority adapter',()=>{
 it('create binds exact RPC and session',async()=>{const f=fixture();expect(await f.api.saveProject({id:P,expected:-1,title:'Garden'})).toEqual({kind:'success',data:row});expect(f.calls).toEqual([{method:'POST',path:'rpc/save_project_v1',body:{p_id:P,p_expected:-1,p_title:'Garden',p_description:'',p_archive:false},token:'a-token'}])});
 it('invalid revision sends nothing',async()=>{const f=fixture();expect((await f.api.saveProject({id:P,expected:-2,title:'Garden'})).kind).toBe('recovery');expect(f.calls).toEqual([])});
 it('signed out sends nothing',async()=>{const f=fixture();f.setAuth(null);expect((await f.api.listProjects()).kind).toBe('permission-denied');expect(f.calls).toEqual([])});
 it('empty list is not failure',async()=>{const f=fixture({ok:true,data:[]});expect(await f.api.listProjects()).toEqual({kind:'empty'});expect(f.calls[0].path).toContain('limit=50&offset=0')});
 it('wrong-owner list fails closed',async()=>{const f=fixture({ok:true,data:[{...row,owner_id:B}]});expect((await f.api.listProjects()).kind).toBe('recovery')});
 it('switch suppresses old result and preserves original bearer',async()=>{const f=fixture();f.onRequest(()=>f.setAuth({userId:B,token:'b-token'}));expect((await f.api.saveProject({id:P,expected:-1,title:'Garden'})).kind).toBe('permission-denied');expect(f.calls[0].token).toBe('a-token')});
 it('stale queued operation cannot start under a different account',async()=>{const calls:Request[]=[];const api=createPrivateProjectService({expectedSession:{userId:A,token:'a-token'},session:async()=>({userId:B,token:'b-token'}),request:async req=>{calls.push(req);return {ok:true,data:row}}});expect((await api.saveProject({id:P,expected:-1,title:'Garden'})).kind).toBe('permission-denied');expect(calls).toEqual([])});
 it('logout suppresses old result',async()=>{const f=fixture();f.onRequest(()=>f.setAuth(null));expect((await f.api.getProgress(P)).kind).toBe('permission-denied')});
 it('revision conflict does not retry',async()=>{const f=fixture({ok:false,status:400,code:'P0001',message:'Project unavailable or revision conflict'});expect((await f.api.saveProject({id:P,expected:0,title:'Garden'})).kind).toBe('conflict');expect(f.calls.length).toBe(1)});
 it('raw permission denial hides server text',async()=>{const f=fixture({ok:false,status:403,code:'42501',message:'private detail'});expect(await f.api.listProjects()).toEqual({kind:'permission-denied',reason:'Sign in or check access.'})});
 it('malformed timestamp fails closed',async()=>{const f=fixture({ok:true,data:{...row,updated_at:null}});expect((await f.api.saveProject({id:P,expected:-1,title:'Garden'})).kind).toBe('recovery')});
 it('unknown failure is recovery, not fake success',async()=>{const f=fixture({ok:false,status:503});expect((await f.api.listProjects()).kind).toBe('recovery')});
 it('null progress is empty, not zero XP',async()=>{const f=fixture({ok:true,data:null});expect(await f.api.getProgress(P)).toEqual({kind:'empty'})});
 it('canonical progress is read only',async()=>{const data={taskCount:2,linkedCount:1,verifiedCount:1,verifiedXp:20};const f=fixture({ok:true,data});expect(await f.api.getProgress(P)).toEqual({kind:'success',data});expect(f.calls[0].body).toEqual({p_project:P})});
 it('inconsistent progress fails closed',async()=>{const f=fixture({ok:true,data:{taskCount:0,linkedCount:1,verifiedCount:1,verifiedXp:20}});expect((await f.api.getProgress(P)).kind).toBe('recovery')});
 it('task uses accepted CAS',async()=>{const f=fixture({ok:true,data:{id:T,project_id:P,title:'Soil',description:'',revision:1,archived_at:null,created_at:row.created_at,updated_at:row.updated_at}});expect((await f.api.saveTask({projectId:P,id:T,expected:0,title:'Soil'})).kind).toBe('success');expect(f.calls[0].body).toMatchObject({p_project:P,p_id:T,p_expected:0})});
 it('mission link is immutable canonical operation',async()=>{const f=fixture({ok:true,data:{task_id:T,instance_id:I,linked_at:row.created_at}});expect((await f.api.linkMission({projectId:P,taskId:T,instanceId:I})).kind).toBe('success');expect(f.calls[0].path).toBe('rpc/link_project_task_v1')});
 it('log replay retains caller UUID and exact text',async()=>{const data={id:I,project_id:P,task_id:T,body:' private ',created_at:row.created_at};const f=fixture({ok:true,data});await f.api.appendLog({id:I,projectId:P,taskId:T,body:data.body});await f.api.appendLog({id:I,projectId:P,taskId:T,body:data.body});expect(f.calls[0]).toEqual(f.calls[1]);expect(f.calls[0].body?.p_body).toBe(data.body)});
});
