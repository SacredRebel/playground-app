import {describe,it,expect} from 'vitest';
import {deviceData,removeScopedDeviceData,resetSharedPreferences,ownProfileExport} from '../src/components/settings/device-data';
import {scopeKeys,safePreferences,readJSON} from '../src/components/settings/device-scope.mjs';
import {initialDraft} from '../src/lib/playground/world-builder';

const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
function storage(entries:Record<string,string>={}){
 const map=new Map(Object.entries(entries));
 return {map,getItem:(k:string)=>map.get(k)??null,removeItem:(k:string)=>{map.delete(k)}};
}
describe('scoped device data',()=>{
 it('excludes stale profiles from another account or guest export',()=>{const p={id:a,display_name:'A',region:'X',public_opt_in:false};expect(ownProfileExport(b,p)).toEqual({});expect(ownProfileExport(null,p)).toEqual({});expect(ownProfileExport(a,p)).toEqual({displayName:'A',region:'X',publicOptIn:false})});
 it('exports only allowlisted shared preferences',()=>{const s=storage({'app-settings':'{"nodeSize":5,"email":"other@example.test","username":"other","providerKey":"secret","unknown":1}',theme:'dark','other-app':'private'});expect(deviceData(s,a)).toEqual({'app-settings':{nodeSize:5},theme:'dark'})});
 it('rejects unknown, malformed and out-of-range preferences',()=>expect(safePreferences({nodeSize:100,globeRotationSpeed:Infinity,autoRotate:'yes',renderQuality:'unknown',reducedMotion:true})).toEqual({reducedMotion:true}));
 it('excludes authentication, provider secrets, and legacy shared avatars',()=>{const s=storage({'sb-auth-token':'secret','playground-github-token':'secret','playground-avatars':'[]','playground-openai-key':'secret','playground-openrouter-key':'secret','wallet-seed':'secret'});expect(deviceData(s,a)).toEqual({})});
 it('includes current account character only, removing unknown fields',()=>{const ka=scopeKeys(a),kb=scopeKeys(b);const s=storage({[ka.character]:'{"version":1,"body":"aarav","secret":"x"}',[kb.character]:'{"version":1,"body":"ananya"}'});expect(deviceData(s,a)).toEqual({[ka.character]:{version:1,body:'aarav',preset:null}})});
 it('keeps guest and account scopes distinct',()=>{const g=scopeKeys(null),k=scopeKeys(a);const s=storage({[g.character]:'{"body":"figure"}',[k.character]:'{"body":"aarav"}'});expect(Object.keys(deviceData(s,null))).toEqual([g.character]);expect(Object.keys(deviceData(s,a))).toEqual([k.character])});
 it('exports both known world-library namespaces for the owner only',()=>{const k=scopeKeys(a),other=scopeKeys(b);const world={id:a,layout:{...initialDraft,extra:'private'}};const s=storage({[k.worlds]:JSON.stringify([world]),[k.legacyWorlds]:JSON.stringify([world]),[other.worlds]:JSON.stringify([world])});expect(deviceData(s,a)).toEqual({[k.worlds]:[{id:a,layout:initialDraft}],[k.legacyWorlds]:[{id:a,layout:initialDraft}]})});
 it('ignores malformed JSON and invalid worlds',()=>{const k=scopeKeys(a);expect(deviceData(storage({[k.character]:'{',[k.worlds]:'[{"id":"bad"}]'}),a)).toEqual({[k.worlds]:[]})});
 it('projects contribution preferences to known specialties',()=>{const k=scopeKeys(a);expect(deviceData(storage({[k.contribution]:'["creator","admin","creator"]'}),a)).toEqual({[k.contribution]:['creator']})});
 it('does not export unknown theme fields',()=>{const k=scopeKeys(a);expect(deviceData(storage({[k.theme]:'{"activeId":"forest","custom":[],"token":"x"}'}),a)).toEqual({[k.theme]:{activeId:'forest',custom:[]}})});
 it('never enumerates browser storage',()=>{const keys:string[]=[];deviceData({getItem:key=>{keys.push(key);return null}},a);expect(new Set(keys)).toEqual(new Set(['app-settings','theme',...Object.values(scopeKeys(a))]))});
 it('rejects invalid owner strings and does not fall back to guest',()=>{for(const id of ['guest','preview','',a+':extra'])expect(()=>scopeKeys(id)).toThrow()});
 it('removes only the selected account records',()=>{const k=scopeKeys(a),other=scopeKeys(b),guest=scopeKeys(null);const s=storage(Object.fromEntries([...Object.values(k),...Object.values(other),...Object.values(guest),'theme','app-settings','sb-auth-token','unrelated'].map(x=>[x,'data'])));expect(removeScopedDeviceData(s,a)).toBe(true);expect([...s.map.keys()].sort()).toEqual([...Object.values(other),...Object.values(guest),'theme','app-settings','sb-auth-token','unrelated'].sort())});
 it('guest removal leaves every account intact',()=>{const g=scopeKeys(null),k=scopeKeys(a);const s=storage({[g.worlds]:'x',[k.worlds]:'y'});expect(removeScopedDeviceData(s,null)).toBe(true);expect(s.map.get(k.worlds)).toBe('y');expect(s.map.has(g.worlds)).toBe(false)});
 it('shared preference reset preserves avatars, credentials and account records',()=>{const k=scopeKeys(a);const s=storage({'app-settings':'x',theme:'x','playground-avatars':'x','sb-auth-token':'x',[k.theme]:'x'});expect(resetSharedPreferences(s)).toBe(true);expect([...s.map.keys()]).toEqual(['playground-avatars','sb-auth-token',k.theme])});
 it('reports partial removal failure without touching other scopes',()=>{const attempted:string[]=[];expect(removeScopedDeviceData({removeItem:k=>{attempted.push(k);if(k===scopeKeys(a).theme)throw Error('blocked')}},a)).toBe(false);expect(attempted).toEqual(Object.values(scopeKeys(a)))});
 it('handles blocked reads without claiming unknown records',()=>expect(deviceData({getItem(){throw Error('blocked')}},a)).toEqual({}));
 it('distinguishes missing data from valid JSON',()=>{expect(readJSON(storage(),'missing')).toBeUndefined();expect(readJSON(storage({x:'false'}),'x')).toBe(false)});
});
