import {describe,it,expect} from 'vitest';
import {validStarter,readStarter,writeStarter,canEnterStarter} from '../src/lib/playground/play-entry';
import {accountReturn} from '../src/lib/playground/member-dashboard';
describe('play entry',()=>{
 it('allows only explicit known starter IDs and a safe login return',()=>{expect(validStarter('aarav')).toBe(true);expect(validStarter('ananya')).toBe(true);expect(validStarter('stylized')).toBe(true);expect(validStarter('https://bad.example')).toBe(false);expect(accountReturn('?next=play')).toBe('/world-portal');expect(accountReturn('?next=//bad.example')).toBe('/account')});
 it('requires the selected human model to actually load',()=>{expect(canEnterStarter('aarav','ananya',false)).toBe(false);expect(canEnterStarter('aarav','aarav',true)).toBe(false);expect(canEnterStarter('aarav','aarav',false)).toBe(true);expect(canEnterStarter('stylized',undefined,false)).toBe(true);expect(canEnterStarter(null,undefined,false)).toBe(false)});
 it('scopes local character ID to account and fails safely when storage is denied',()=>{const m=new Map<string,string>();const storage={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)}};expect(writeStarter(storage,'one','ananya')).toBe(true);expect(readStarter(storage,'two')).toBeNull();expect(readStarter(storage,'one')).toBe('ananya');expect(readStarter({getItem:()=>{throw Error()}},'one')).toBeNull()});
});
