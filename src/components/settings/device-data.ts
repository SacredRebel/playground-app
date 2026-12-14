import {parseCharacter} from '../../character/character-store';
import {validateTheme} from '../../lib/playground/theme/theme';
import {cleanDraft,validateDraft} from '../../lib/playground/world-builder';
import {validWorldId} from '../../lib/playground/world-library';
import {cleanSpecialties} from '../../lib/playground/contribution-preferences';
import {scopeKeys,safePreferences,readJSON,removeKeys,sharedKeys,ownProfileExport} from './device-scope.mjs';

type ReadStore=Pick<Storage,'getItem'>;
function cleanThemes(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return undefined;
 const record=value as Record<string,unknown>;
 const custom=Array.isArray(record.custom)?record.custom.slice(0,20).flatMap(t=>{try{return [validateTheme(t)]}catch{return []}}):[];
 const activeId=typeof record.activeId==='string'&&/^[a-z0-9-]{1,48}$/.test(record.activeId)?record.activeId:'night-gold';
 return {activeId,custom};
}
function cleanWorlds(value:unknown){
 if(!Array.isArray(value))return undefined;
 return value.slice(0,20).flatMap(row=>row&&typeof row.id==='string'&&validWorldId(row.id)&&validateDraft(row.layout)?[{id:row.id,layout:cleanDraft(row.layout)}]:[]);
}
// Export only named, validated records for the current account or shared guest preview.
// Never enumerate origin storage, include legacy shared avatar/identity notes, or export credentials.
export function deviceData(store:ReadStore,owner:string|null=null){
 const keys=scopeKeys(owner);
 const out:Record<string,unknown>={};
 const preferences=safePreferences(readJSON(store,'app-settings'));
 if(Object.keys(preferences).length)out['app-settings']=preferences;
 try{const theme=store.getItem('theme');if(theme==='dark'||theme==='light')out.theme=theme}catch{/* blocked storage */}
 const character=readJSON(store,keys.character);
 if(character&&typeof character==='object'&&!Array.isArray(character))out[keys.character]=parseCharacter(character);
 const themes=cleanThemes(readJSON(store,keys.theme));if(themes)out[keys.theme]=themes;
 for(const key of [keys.worlds,keys.legacyWorlds]){const worlds=cleanWorlds(readJSON(store,key));if(worlds)out[key]=worlds;}
 const contribution=readJSON(store,keys.contribution);if(Array.isArray(contribution))out[keys.contribution]=cleanSpecialties(contribution);
 return out;
}
export function removeScopedDeviceData(store:Pick<Storage,'removeItem'>,owner:string|null){
 return removeKeys(store,Object.values(scopeKeys(owner)));
}
export function resetSharedPreferences(store:Pick<Storage,'removeItem'>){
 return removeKeys(store,sharedKeys);
}

export {ownProfileExport};
