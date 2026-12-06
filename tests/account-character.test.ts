import {describe,expect,it} from 'vitest';
import {accountCharacterRow,characterFromRow,clearedCharacterRow,missingSchema,parsePortableCard,readConsent,requestGate,writeConsent} from '../src/lib/playground/account-character';

const preset={version:1,stockId:'aarav',height:1.7,width:1,smile:.2,brow:.1} as const;

describe('B-09 account character (client)',()=>{
 it('sends only stock bodies, matching bounded presets and listed eye colours',()=>{
  expect(accountCharacterRow({version:1,body:'aarav',preset},'#426b70')).toEqual({stock_body:'aarav',stock_preset:preset,eye_color:'#426b70'});
  // An imported or simple figure never reaches the account; a preset for another body is dropped.
  expect(accountCharacterRow({version:1,body:'figure',preset:null},'#426b70')).toEqual({stock_body:null,stock_preset:null,eye_color:'#426b70'});
  expect(accountCharacterRow({version:1,body:'ananya',preset},undefined).stock_preset).toBeNull();
  expect(accountCharacterRow({version:1,body:'aarav',preset:{...preset,height:9}},'#000000')).toEqual({stock_body:'aarav',stock_preset:null,eye_color:null});
  expect(clearedCharacterRow).toEqual({stock_body:null,stock_preset:null,eye_color:null});
 });
 it('reads back only valid account rows',()=>{
  expect(characterFromRow({stock_body:'aarav',stock_preset:preset,eye_color:'#56724d'})).toEqual({record:{version:1,body:'aarav',preset},eyeColor:'#56724d'});
  expect(characterFromRow({stock_body:'ananya',stock_preset:preset,eye_color:'red'})).toEqual({record:{version:1,body:'ananya',preset:null},eyeColor:null});
  expect(characterFromRow({stock_body:null})).toBeNull();
  expect(characterFromRow({stock_body:'figure'})).toBeNull();
  expect(characterFromRow(null)).toBeNull();
 });
 it('rebuilds the server card from an allow-list and drops identity fields',()=>{
  const card=parsePortableCard({v:1,body:'ananya',colors:{skin:'#AABBCC',hair:'#112233',outfit:'#445566',eyes:'#426b70'},outfit:'robe-1',items:['ok-1','BAD ID',7],name:'Mark',email:'x@y',user_id:'u'});
  expect(card).toEqual({v:1,body:'ananya',colors:{skin:'#aabbcc',hair:'#112233',outfit:'#445566',eyes:'#426b70'},outfit:'robe-1',items:['ok-1']});
  expect(JSON.stringify(card)).not.toMatch(/Mark|x@y|user_id/);
  expect(parsePortableCard(null)).toBeNull();
  expect(parsePortableCard({v:2,body:'ananya',colors:{skin:'#000000',hair:'#000000',outfit:'#000000'}})).toBeNull();
  expect(parsePortableCard({v:1,body:'figure',colors:{skin:'#000000',hair:'#000000',outfit:'#000000'}})).toBeNull();
  expect(parsePortableCard({v:1,body:'aarav',colors:{skin:'#000000',hair:'#000000',outfit:'#000000',eyes:'#ffffff'},items:Array.from({length:40},(_,i)=>'i'+i)})?.items).toHaveLength(32);
 });
 it('recognises a server without the B-09 migration',()=>{
  expect(missingSchema({code:'42703',message:'column higher_selves.stock_body does not exist'})).toBe(true);
  expect(missingSchema({code:'PGRST202',message:'Could not find the function'})).toBe(true);
  expect(missingSchema({code:'PGRST204',message:"Could not find the 'stock_body' column"})).toBe(true);
  expect(missingSchema({code:'42501',message:'permission denied'})).toBe(false);
  expect(missingSchema(null)).toBe(false);
 });
 it('lets only the newest request for the current account land',()=>{
  const gate=requestGate();
  const a=gate.begin('alice');expect(gate.live(a,'alice')).toBe(true);
  // Account switch: the old answer is stale even though it is the newest ticket.
  expect(gate.live(a,'bob')).toBe(false);expect(gate.live(a,null)).toBe(false);
  const b=gate.begin('alice');expect(gate.live(a,'alice')).toBe(false);expect(gate.live(b,'alice')).toBe(true);
  gate.cancel();expect(gate.live(b,'alice')).toBe(false);
 });
 it('keeps consent per account and off by default',()=>{
  const store=new Map<string,string>();
  const g=globalThis as unknown as {localStorage?:Storage};const previous=g.localStorage;
  g.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>void store.set(k,v),removeItem:k=>void store.delete(k)} as Storage;
  try{
   expect(readConsent('alice')).toBe(false);expect(readConsent(null)).toBe(false);
   writeConsent('alice',true);expect(readConsent('alice')).toBe(true);expect(readConsent('bob')).toBe(false);
   writeConsent('alice',false);expect(readConsent('alice')).toBe(false);
  }finally{g.localStorage=previous}
 });
});
