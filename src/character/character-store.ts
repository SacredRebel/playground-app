// The person's character record, kept on this device per account (or guest).
// Swap point for B-09: replace readCharacter and saveCharacter with the account record.
import {parseStockPreset,stockIds,type StockPreset} from './stock-preset.mjs';

export type Body='aarav'|'ananya'|'figure';
export type CharacterRecord={version:1;body:Body|null;preset:StockPreset|null};
export const emptyCharacter:CharacterRecord={version:1,body:null,preset:null};
const key=(owner:string|null)=>'playground-character-v1:'+(owner??'guest');
export const isBody=(v:unknown):v is Body=>v==='figure'||typeof v==='string'&&stockIds.includes(v);

export function parseCharacter(value:unknown):CharacterRecord{
 const v=(value&&typeof value==='object'?value:{}) as Record<string,unknown>;
 let preset:StockPreset|null=null;
 try{preset=v.preset?parseStockPreset(v.preset):null}catch{/* a damaged preset falls back to the body's own */}
 return {version:1,body:isBody(v.body)?v.body:null,preset};
}
export function readCharacter(owner:string|null):CharacterRecord{
 try{return parseCharacter(JSON.parse(localStorage.getItem(key(owner))||'null'))}catch{return emptyCharacter}
}
export function saveCharacter(owner:string|null,record:CharacterRecord){
 try{localStorage.setItem(key(owner),JSON.stringify(record))}catch{/* storage unavailable: the choice lasts for this visit */}
}
