// V2 is intentionally fail-closed: the accepted B-11 baseline alone is not V2.
export type Contact={id:string;state:'pending'|'accepted';outgoing:boolean;name:string;online:boolean};
export type Thread={id:string;kind:'direct'|'group'|'channel';title:string;scheduledAt:string|null;state:'pending'|'active';owner:boolean;unread:number};
export type Message={id:string;mine:boolean;name:string;text:string;at:number};
export type Prefs={allowRequests:boolean;showOnline:boolean;notifyInApp:boolean};
export type Snapshot={preferences:Prefs;blocks:{id:string;name:string}[];code:string;contacts:Contact[];threads:Thread[];thread:string|null;messages:Message[]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function record(value:unknown,keys:string[]):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(value,k)))throw Error('Incompatible Connect response');
 return value as Record<string,unknown>;
}
function id(value:unknown):string{if(typeof value!=='string'||!uuid.test(value))throw Error('Invalid Connect ID');return value;}
function bool(value:unknown):boolean{if(typeof value!=='boolean')throw Error('Invalid Connect flag');return value;}
function string(value:unknown,max:number):string{if(typeof value!=='string'||![...value].length||[...value].length>max)throw Error('Invalid Connect text');return value;}
function list<T extends {id:string}>(value:unknown,max:number,parse:(v:unknown)=>T):T[]{
 if(!Array.isArray(value)||value.length>max)throw Error('Invalid Connect list');
 const rows=value.map(parse);if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Duplicate Connect ID');return rows;
}
function state(value:unknown):'pending'|'active'{if(value!=='pending'&&value!=='active')throw Error('Invalid membership');return value;}
export function parseConnectSnapshot(value:unknown):Snapshot{
 const s=record(value,['code','contacts','threads','thread','messages','preferences','blocks']);
 const p=record(s.preferences,['allowRequests','showOnline','notifyInApp']);
 const contacts=list(s.contacts,100,v=>{const c=record(v,['id','state','outgoing','name','online']);if(c.state!=='pending'&&c.state!=='accepted')throw Error('Invalid contact');return {id:id(c.id),state:c.state,outgoing:bool(c.outgoing),name:string(c.name,80),online:bool(c.online)} satisfies Contact;});
 const threads=list(s.threads,120,v=>{const t=record(v,['id','kind','title','scheduledAt','state','owner','unread']);if(t.kind!=='direct'&&t.kind!=='group'&&t.kind!=='channel')throw Error('Invalid thread kind');if(t.scheduledAt!==null&&(typeof t.scheduledAt!=='string'||!Number.isFinite(Date.parse(t.scheduledAt))))throw Error('Invalid gathering time');if(typeof t.unread!=='number'||!Number.isSafeInteger(t.unread)||t.unread<0)throw Error('Invalid unread count');return {id:id(t.id),kind:t.kind,title:string(t.title,60),scheduledAt:t.scheduledAt===null?null:string(t.scheduledAt,64),state:state(t.state),owner:bool(t.owner),unread:t.unread} satisfies Thread;});
 const thread=s.thread===null?null:id(s.thread);
 const messages=list(s.messages,100,v=>{const m=record(v,['id','mine','name','text','at']);if(typeof m.at!=='number'||!Number.isFinite(m.at)||!Number.isFinite(new Date(m.at).getTime()))throw Error('Invalid message time');return {id:id(m.id),mine:bool(m.mine),name:string(m.name,80),text:string(m.text,2000),at:m.at};});
 // The RPC can echo an unauthorized requested thread ID, but never its contents.
 if(messages.length&&!threads.some(t=>t.id===thread&&t.state==='active'))throw Error('Unauthorized message projection');
 const blocks=list(s.blocks,10000,v=>{const b=record(v,['id','name']);return {id:id(b.id),name:string(b.name,80)};});
 return {code:id(s.code),contacts,threads,thread,messages,blocks,preferences:{allowRequests:bool(p.allowRequests),showOnline:bool(p.showOnline),notifyInApp:bool(p.notifyInApp)}};
}
