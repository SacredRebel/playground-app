import type {Snapshot} from './connect-snapshot';

export type PendingSend = {thread:string;id:string;text:string};
export type SendResolution = {confirmed:PendingSend[];inaccessible:PendingSend[]};

// Account-mounted memory only. Never queue or send a message automatically.
export function createConnectSendRecovery(makeId:()=>string=()=>crypto.randomUUID()){
 const pending=new Map<string,PendingSend>();
 return {
  get(thread:string){return pending.get(thread);},
  prepare(thread:string,text:string):PendingSend|null{
   if(!text.trim())return null;
   const previous=pending.get(thread);
   if(previous)return previous.text===text?previous:null;
   const next={thread,id:makeId(),text};pending.set(thread,next);return next;
  },
  discard(thread:string,id:string):boolean{
   if(pending.get(thread)?.id!==id)return false;
   return pending.delete(thread);
  },
  reconcile(snapshot:Snapshot):SendResolution{
   const confirmed:PendingSend[]=[],inaccessible:PendingSend[]=[];
   for(const [thread,send] of pending){
    if(!snapshot.threads.some(t=>t.id===thread&&t.state==='active')){
     inaccessible.push(send);pending.delete(thread);continue;
    }
    if(snapshot.thread===thread&&snapshot.messages.some(m=>m.id===send.id&&m.mine&&m.text===send.text)){
     confirmed.push(send);pending.delete(thread);
    }
   }
   return {confirmed,inaccessible};
  }
 };
}
