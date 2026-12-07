export type OperationState<T> = {kind:'loading'}|{kind:'empty'}|{kind:'success';data:T}|{kind:'conflict'|'permission-denied'|'recovery';reason:string};
export type Result<T> = Exclude<OperationState<T>,{kind:'loading'}>;
export type Project = {id:string;owner_id:string;title:string;description:string;revision:number;archived_at:string|null;created_at:string;updated_at:string};
export type Task = {id:string;project_id:string;title:string;description:string;revision:number;archived_at:string|null;created_at:string;updated_at:string};
export type Link = {task_id:string;instance_id:string;linked_at:string};
export type Log = {id:string;project_id:string;task_id:string|null;body:string;created_at:string};
export type Progress = {taskCount:number;linkedCount:number;verifiedCount:number;verifiedXp:number};
export type Save = {id:string;expected:number;title:string;description?:string;archive?:boolean};
export type Request = {method:'GET'|'POST';path:string;body?:Record<string,unknown>;token:string};
export type Response = {ok:true;data:unknown}|{ok:false;status:number;code?:string;message?:string};
export type PrivateProjectService = {
 listProjects(offset?:number):Promise<Result<Project[]>>;
 saveProject(input:Save):Promise<Result<Project>>;
 saveTask(input:Save&{projectId:string}):Promise<Result<Task>>;
 linkMission(input:{projectId:string;taskId:string;instanceId:string}):Promise<Result<Link>>;
 appendLog(input:{projectId:string;taskId?:string|null;id:string;body:string}):Promise<Result<Log>>;
 getProgress(projectId:string):Promise<Result<Progress>>;
};
export function createPrivateProjectService(options:{expectedSession?:{userId:string;token:string};session:()=>Promise<{userId:string;token:string}|null>;request:(request:Request)=>Promise<Response>}):PrivateProjectService;
