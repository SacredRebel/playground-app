import type {Draft,Piece} from './world-builder';
export type LocalDesignOperation={type:'add';id:string;kind:string;x:number;z:number}|{type:'transform';id:string;patch:Partial<{x:number;z:number;rotation:number;scale:number}>};
export type DesignPreview={kind:'preview';message:string;operation:LocalDesignOperation;revision:number;permission:'current-local-draft';confirmation:'explicit';recovery:string};
export type DesignResponse=DesignPreview|{kind:'answer'|'unsupported';message:string};
export type DesignApply={kind:'success';draft:Draft;message:string}|{kind:'conflict'|'recovery';message:string};
export function createDesignIntentEngine(validateDraft:(x:unknown)=>x is Draft,cleanDraft:(x:Draft)=>Draft):{preview(input:unknown,draft:Draft,selected:string,revision:number):DesignResponse;apply(proposal:unknown,draft:Draft,selected:string,revision:number):DesignApply;inspect(proposal:unknown,draft:Draft,selected:string,revision:number):{before:Piece|null;after:Piece|null;layout:Draft}|null;discard(proposal:unknown):boolean};
