import {describe,expect,it} from 'vitest';
import {createGameSync,mergeProgress,newGame,parseAnswer,parseResume,parseSave,progressFromDevice,syncKey,type GameSave,type Rpc} from '../src/lib/playground/game-save';
const A='00000000-0000-4000-8000-00000000000a',B='00000000-0000-4000-8000-00000000000b';
const memory=()=>{const m=new Map<string,string>();return {m,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)}};
const at=(x:number,rooms:string[]=[]):GameSave=>({...newGame('village'),position:{x,y:0,z:1},orientation:{heading:90,pitch:0},progress:{...newGame().progress,places:rooms.length?{'farm-stand':{entered:true,rooms}}:{}}});
// The database rules that matter to the engine: compare-and-swap, one id per write, owner binding.
function server(){
 let row:null|{revision:number;save:GameSave|null;write:string;device:string}=null;
 const s={user:A as string|null,down:false,loseAnswer:false,writes:0,
  current:()=>row&&{slot:'auto',revision:row.revision,save:row.save,deviceId:row.device,savedAt:'2026-12-22T00:00:00Z'},
  clear(){row={revision:(row?.revision??-1)+1,save:null,write:crypto.randomUUID(),device:B}},
  rpc:(async(name,a)=>{
   if(s.down)throw Error('network');
   if(name==='lemuria_resume_v1')return {error:null,data:{v:1,accountId:s.user,displayName:'',member:true,character:null,saves:row?[s.current()]:[],missions:{accepted:0,verified:0},rooms:[]}};
   if(name==='lemuria_clear_game_v1'){if(row?.revision!==a.p_expected)return {error:null,data:{status:'conflict',replayed:false,current:s.current()}};s.clear();return {error:null,data:{status:'saved',replayed:false,current:s.current()}}}
   if(a.p_owner!==s.user)return {data:null,error:{code:'42501'}};
   const reply=(status:string,replayed=false)=>({error:null,data:{status,replayed,current:s.current()}});
   if(row&&row.write===a.p_write)return reply('saved',true);
   if((row?.revision??-1)!==a.p_expected)return reply('conflict');
   row={revision:(row?.revision??-1)+1,save:a.p_save as GameSave,write:a.p_write as string,device:a.p_device as string};s.writes++;
   if(s.loseAnswer){s.loseAnswer=false;throw Error('answer lost')}
   return reply('saved');
  }) as Rpc};
 return s;
}
const sync=(s:ReturnType<typeof server>,storage=memory(),device=A)=>createGameSync({owner:A,rpc:s.rpc,storage,deviceId:device,currentUser:async()=>s.user,quietMs:1e6,maxMs:1e6});

describe('game save contract',()=>{
 it('accepts a real save and refuses malformed ones whole',()=>{
  expect(parseSave(at(3,['Living hall']))).toEqual(at(3,['Living hall']));
  const g=at(1);
  for(const bad of [null,[],{...g,version:2},{...g,xp:5},{...g,destination:'moon'},{...g,world:'../x'},{...g,position:null},{...g,position:{x:NaN,y:0,z:0}},{...g,position:{x:1e9,y:0,z:0}},{...g,orientation:{heading:361,pitch:0}},
   {...g,progress:{...g.progress,stewardship:1.5}},{...g,progress:{...g.progress,tokens:1}},{...g,progress:{...g.progress,activities:{garden:{round:3,attempts:1}}}},{...g,progress:{...g.progress,places:{a:{entered:true,rooms:['x','x']}}}},{...g,progress:{...g.progress,places:{a:{entered:true,rooms:['<b>']}}}}])expect(parseSave(bad)).toBeNull();
 });
 it('combines two devices without losing progress',()=>{
  const a=newGame().progress,b=newGame().progress;
  a.places={barn:{entered:true,rooms:['Loft']}};b.places={barn:{entered:false,rooms:['Stalls']}};a.garden.north=2;b.garden.south=1;
  a.activities={water:{round:2,attempts:5}};b.activities={water:{round:3,attempts:3},garden:{round:1,attempts:1}};b.journey.worlds=['lemurian-sanctuary'];a.stewardship=2;
  const m=mergeProgress(a,b);
  expect(m.places.barn).toEqual({entered:true,rooms:['Loft','Stalls']});expect(m.garden).toEqual({north:2,middle:0,south:1});
  expect(m.activities).toEqual({water:{round:3,attempts:3},garden:{round:1,attempts:1}});expect(m.journey.worlds).toEqual(['lemurian-sanctuary']);expect(m.stewardship).toBe(2);
 });
 it('reads the Worlds device formats and drops what it does not know',()=>{
  const p=progressFromDevice({campaign:JSON.stringify({garden:{north:2,middle:9},activities:{garden:{round:3,attempts:4},bad:{round:5,attempts:1}},journey:{moved:true,gates:['water-temple',7]}}),places:JSON.stringify({village:{entered:false,rooms:['Café']}}),stewardship:'2'});
  expect(p.garden).toEqual({north:2,middle:0,south:0});expect(p.activities).toEqual({garden:{round:3,attempts:4}});expect(p.journey.gates).toEqual(['water-temple']);expect(p.places.village).toEqual({entered:true,rooms:['Café']});expect(p.stewardship).toBe(2);
  expect(parseSave({...newGame(),progress:p})).not.toBeNull();expect(progressFromDevice({campaign:'{broken'})).toEqual(newGame().progress);
 });
 it('refuses unexpected server answers and another account',()=>{
  expect(parseAnswer({status:'saved',replayed:false,current:{slot:'auto'}})).toBeNull();
  expect(parseResume({v:1,accountId:B,displayName:'',member:false,character:null,saves:[],missions:{accepted:0,verified:0},rooms:[]},A)).toBeNull();
 });
});
describe('autosave engine',()=>{
 it('saves and resumes on a new device',async()=>{
  const s=server(),one=sync(s);await one.open();one.update(at(4,['Kitchen']));expect(await one.close()).toBe(true);
  expect((await sync(s,memory(),B).open())?.saves[0].save).toEqual(at(4,['Kitchen']));
 });
 it('finishes an interrupted write exactly once after a restart',async()=>{
  const s=server(),disk=memory(),one=sync(s,disk);await one.open();s.loseAnswer=true;one.update(at(5));await one.flush();
  expect(one.status.state).toBe('offline');one.stop();
  const two=sync(s,disk),r=await two.open();expect(s.writes).toBe(1);expect(r?.saves[0].revision).toBe(0);expect(disk.getItem(syncKey(A))).toBeNull();
 });
 it('keeps play on the device while offline',async()=>{
  const s=server(),disk=memory(),one=sync(s,disk);await one.open();s.down=true;one.update(at(6));await one.flush();one.update(at(7));expect(await one.close()).toBe(false);
  s.down=false;const r=await sync(s,disk).open();expect(r?.saves[0].save?.position?.x).toBe(7);
 });
 it('merges a stale device instead of overwriting',async()=>{
  const s=server(),one=sync(s),two=sync(s,memory(),B);await one.open();await two.open();
  one.update(at(1,['Hall']));await one.flush();two.update(at(2,['Loft']));await two.flush();
  const saved=s.current()?.save;expect(saved?.position?.x).toBe(2);expect(saved?.progress.places['farm-stand'].rooms.sort()).toEqual(['Hall','Loft']);expect(two.status.merged).toBe(true);
  // The game on device two never adopted the merge and keeps sending its own view.
  two.update(at(3,['Loft']));await two.flush();expect(s.current()?.save?.progress.places['farm-stand'].rooms.sort()).toEqual(['Hall','Loft']);
 });
 it('does not resurrect a journey cleared elsewhere',async()=>{
  const s=server(),one=sync(s);await one.open();one.update(at(1,['Hall']));await one.flush();s.clear();one.update(at(2,['Hall']));await one.flush();
  expect(one.status.state).toBe('cleared-elsewhere');expect(s.current()?.save).toBeNull();
 });
 it('starts over only on request, and refuses when another device saved meanwhile',async()=>{
  const s=server(),one=sync(s),two=sync(s,memory(),B);await one.open();one.update(at(1,['Hall']));await one.flush();await two.open();
  one.update(at(2,['Loft']));await one.flush();expect((await two.startOver()).kind).toBe('conflict');
  expect((await one.startOver()).kind).toBe('saved');expect(s.current()?.save).toBeNull();
  one.update(at(9));await one.flush();expect(s.current()?.save?.progress.places).toEqual({});
 });
 it('never writes after the account changes',async()=>{
  const s=server(),disk=memory(),one=sync(s,disk);await one.open();one.update(at(1));s.user=B;await one.flush();
  expect(one.status.state).toBe('signed-out');expect(s.writes).toBe(0);expect(disk.getItem(syncKey(B))).toBeNull();expect(disk.getItem(syncKey(A))).not.toBeNull();
 });
});
