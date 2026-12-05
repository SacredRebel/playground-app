import {LEMURIA_WORLDS_URL} from '../../data/communities';

// Which world Playground may frame for a community. Only addresses written in this repository:
// a database row can never choose what gets loaded inside Playground.
export function worldFor(id:string):{id:string;name:string;url:string}|null{
 if(id!=='lemuria'&&id!=='lemuria-worlds')return null;
 return {id:'lemuria',name:'Lemuria',url:LEMURIA_WORLDS_URL.replace(/\/$/,'')+'/portal'};
}


// The input handshake carries only a control bit, never identity or account data.
export const WORLD_INPUT_PROTOCOL='playground.world-input.v1';
export type WorldInputRequest={protocol:typeof WORLD_INPUT_PROTOCOL;kind:'set';session:string;seq:number;paused:boolean};
export function isWorldInputAck(data:unknown,request:WorldInputRequest):boolean{
 if(!data||typeof data!=='object'||Array.isArray(data))return false;
 const m=data as Record<string,unknown>;
 return Object.keys(m).length===5&&m.protocol===WORLD_INPUT_PROTOCOL&&m.kind==='ack'&&m.session===request.session&&m.seq===request.seq&&m.paused===request.paused;
}
export function acceptsWorldInputAck(event:Pick<MessageEvent,'origin'|'source'|'data'>,origin:string,source:Window|null,request:WorldInputRequest):boolean{
 return source!==null&&event.origin===origin&&event.source===source&&isWorldInputAck(event.data,request);
}
