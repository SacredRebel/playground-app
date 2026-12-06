// B-09 account character: the opt-in bridge between this device's character and the account record.
// Nothing here runs without explicit consent; without it the body stays on this device only.
import {options} from '../../character/avatar-style';
import {parseStockPreset,stockIds,type StockPreset} from '../../character/stock-preset.mjs';
import type {CharacterRecord} from '../../character/character-store';
import type {CharacterCard} from '../../character/card';

export const LEGACY_COLUMNS='name,skin,outfit,hair,path';
export const ACCOUNT_COLUMNS=LEGACY_COLUMNS+',stock_body,stock_preset,eye_color';
export const CARD_RPC='my_portable_character_card_v1';

const consentKey=(uid:string)=>'playground-character-sync-v1:'+uid;
export function readConsent(uid:string|null|undefined){if(!uid)return false;try{return localStorage.getItem(consentKey(uid))==='on'}catch{return false}}
export function writeConsent(uid:string,on:boolean){try{if(on)localStorage.setItem(consentKey(uid),'on');else localStorage.removeItem(consentKey(uid))}catch{/* consent lasts for this visit only */}}

// A server without the B-09 migration answers with an unknown column or function; treat that as "not available yet".
export function missingSchema(error:{code?:string;message?:string}|null|undefined){
 if(!error)return false;
 return ['42703','42883','PGRST202','PGRST204'].includes(error.code??'')||/column .* does not exist|could not find the .* (column|function)/i.test(error.message??'');
}

const eyeIds:readonly string[]=options.eyeColor.map(([id])=>id);
const stockBody=(v:unknown):v is string=>typeof v==='string'&&stockIds.includes(v);
const preset=(v:unknown):StockPreset|null=>{try{return v?parseStockPreset(v):null}catch{return null}};

// Only stock bodies, their bounded proportions and a listed eye colour go to the account. Never an imported model.
export function accountCharacterRow(record:CharacterRecord,eyeColor:string|undefined){
 const body=stockBody(record.body)?record.body:null;
 const p=body&&record.preset?.stockId===body?preset(record.preset):null;
 return {stock_body:body,stock_preset:p,eye_color:eyeColor&&eyeIds.includes(eyeColor)?eyeColor:null};
}
export const clearedCharacterRow={stock_body:null,stock_preset:null,eye_color:null};

// Read back the account record into this device's shape; anything unexpected is dropped, not trusted.
export function characterFromRow(row:Record<string,unknown>|null|undefined):{record:CharacterRecord;eyeColor:string|null}|null{
 if(!row||!stockBody(row.stock_body))return null;
 const p=preset(row.stock_preset);
 return {record:{version:1,body:row.stock_body as CharacterRecord['body'],preset:p?.stockId===row.stock_body?p:null},
  eyeColor:typeof row.eye_color==='string'&&eyeIds.includes(row.eye_color)?row.eye_color:null};
}

// The server card is rebuilt from an allow-list too, so a malformed or widened response cannot carry identity.
const hex=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;
const ref=(v:unknown)=>typeof v==='string'&&/^[a-z0-9-]{1,64}$/.test(v)?v:null;
export function parsePortableCard(value:unknown):CharacterCard|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;const c=(v.colors&&typeof v.colors==='object'?v.colors:{}) as Record<string,unknown>;
 if(v.v!==1||!stockBody(v.body))return null;
 const skin=hex(c.skin),hair=hex(c.hair),outfit=hex(c.outfit);
 if(!skin||!hair||!outfit)return null;
 const eyes=hex(c.eyes);
 return {v:1,body:v.body as CharacterCard['body'],colors:{skin,hair,outfit,eyes:eyes&&eyeIds.includes(eyes)?eyes:null},
  outfit:ref(v.outfit),items:Array.isArray(v.items)?v.items.map(ref).filter((x):x is string=>x!==null).slice(0,32):[]};
}

// Only the newest request for the current account may land; account switches and logout cancel the rest.
// Loads and saves use separate gates, so a save never cancels the load it follows.
export type Ticket={id:number;account:string|null};
export function requestGate(){
 let n=0;
 return {
  begin:(account:string|null):Ticket=>({id:++n,account}),
  live:(t:Ticket,account:string|null)=>t.id===n&&t.account===account,
  cancel(){n++},
 };
}
