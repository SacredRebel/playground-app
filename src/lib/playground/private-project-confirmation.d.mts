import type {Project,Task,Save} from './private-project-service.mjs';
export type WriteContext = {userId:string;sessionEpoch:string;now:number;newId?:string;project?:Project|null;task?:Task|null};
export type ProjectWriteCommand =
 Readonly<{method:'saveProject';args:Readonly<Save>}> |
 Readonly<{method:'saveTask';args:Readonly<Save&{projectId:string}>}> |
 Readonly<{method:'appendLog';args:Readonly<{projectId:string;taskId:string|null;id:string;body:string}>}>;
type Unavailable = {kind:'unavailable'};
type Prepared = Readonly<{kind:'prepared';command:ProjectWriteCommand;scope:Readonly<{userId:string;sessionEpoch:string;projectRevision:number|null;taskRevision:number|null}>;expiresAt:number}>;
/** Trusted app state only. Never pass model-supplied identity, session epoch, or clock. */
export function preparePrivateProjectWrite(input:unknown,ctx:WriteContext):Prepared|Unavailable;
/** In-memory one-use proposal. The trusted UI alone may invoke takeAfterUserConfirmation. Server authorization and revision checks still apply. */
export function bindPrivateProjectConfirmation(input:unknown,ctx:WriteContext):Unavailable|Readonly<{kind:'awaiting-user';command:ProjectWriteCommand;expiresAt:number;cancel():void;takeAfterUserConfirmation(current:WriteContext):Unavailable|Readonly<{kind:'ready';command:ProjectWriteCommand}>}>;
