import {describe,it,expect} from 'vitest';
import {parsePrivateProjectIntent as parse} from '../src/lib/playground/private-project-intent.mjs';
const p='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',t='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
describe('V17 inert project intent proposals',()=>{
 const good=[
 ['listProjects',{},false,false],['getProject',{projectId:p.toUpperCase()},false,true],
 ['listTasks',{projectId:p,after:t},false,true],['listLogs',{projectId:p},false,true],
 ['getTaskLink',{taskId:t},false,true],['getProgress',{projectId:p},false,false],
 ['createProject',{title:'Garden'},true,false],['editProject',{projectId:p,expected:0,title:'Garden'},true,false],
 ['createTask',{projectId:p,title:'Soil'},true,false],['editTask',{projectId:p,taskId:t,expected:1,title:'Soil'},true,false],
 ['appendLog',{projectId:p,taskId:null,body:' private '},true,false]
 ] as const;
 for(const [operation,args,confirm,needs] of good)it('proposes '+operation,()=>{
  const r=parse({operation,args});expect(r).toMatchObject({kind:'proposal',operation,requiresUserConfirmation:confirm,requiresAcceptedRecoveryReads:needs});expect(Object.isFrozen(r)).toBe(true);
 });
 const bad:unknown[]=[
 {operation:'editTask',args:{projectId:p,taskId:t,expected:-1,title:'x'}},
 {operation:'editProject',args:{projectId:p,title:'x'}},
 {operation:'createProject',args:{title:' '}},
 {operation:'createProject',args:{title:'🌱'.repeat(121)}},
 {operation:'createTask',args:{projectId:p,title:'x',owner_id:t}},
 {operation:'getProject',args:{projectId:'x&select=*'}},
 {operation:'listTasks',args:{projectId:p,after:'&limit=999'}},
 {operation:'listProjects',args:{token:'secret'}},
 ...['awardXp','linkMission','deleteAccount','invite','executeSql','constructor'].map(operation=>({operation,args:{}})),
 {operation:'appendLog',args:{projectId:p,body:'\0'}},
 {operation:'editTask',args:{projectId:p,taskId:t,expected:2147483648,title:'x'}},
 {operation:'listProjects',args:{},confirmed:true},null,{operation:'listProjects',args:[]}
 ];
 bad.forEach((input,i)=>it('rejects invalid input '+i,()=>expect(parse(input)).toEqual({kind:'invalid'})));
 it('normalizes identifiers but preserves exact user text',()=>{
  expect(parse({operation:'appendLog',args:{projectId:p.toUpperCase(),body:' private '}})).toMatchObject({args:{projectId:p,body:' private '}});
 });
});
