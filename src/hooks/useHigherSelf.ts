import {normalizeStyle,readStyle,styleKey} from '../character/avatar-style';
import {readCharacter,type CharacterRecord} from '../character/character-store';
import {useHumanAvatar} from '../character/HumanAvatarContext';
import {useEffect,useRef,useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {defaultSelf,readPreview,STORAGE,validateSelf,type HigherSelf} from '../lib/playground/higher-self';
import {ACCOUNT_COLUMNS,LEGACY_COLUMNS,accountCharacterRow,characterFromRow,clearedCharacterRow,missingSchema,readConsent,requestGate,writeConsent} from '../lib/playground/account-character';

// 'unknown' until the first account read; 'unavailable' when the server has not installed B-09 yet.
export type AccountCharacterState='unknown'|'available'|'unavailable';
type Saved={record:CharacterRecord;eyeColor:string|null}|null;

export function useHigherSelf(){
 const {session}=useIdentity();const uid=session?.user.id??null;const {restore}=useHumanAvatar();
 const [value,setValue]=useState<HigherSelf>(()=>backend?defaultSelf:readPreview());const [loading,setLoading]=useState(Boolean(backend&&uid));const [error,setError]=useState('');
 const [consent,setConsentState]=useState(()=>readConsent(uid));const [schema,setSchema]=useState<AccountCharacterState>('unknown');const [saved,setSaved]=useState<Saved>(null);
 const current=useRef(uid);current.current=uid;
 const loads=useRef(requestGate()),saves=useRef(requestGate());
 useEffect(()=>{
  const ticket=loads.current.begin(uid);saves.current.cancel();
  setError('');setSaved(null);setSchema('unknown');setConsentState(readConsent(uid));
  if(!backend){setValue(readPreview());return}
  setValue(defaultSelf);if(!uid){setLoading(false);return}setLoading(true);
  const live=()=>loads.current.live(ticket,current.current);
  void (async()=>{
   let res=await backend.from('higher_selves').select(ACCOUNT_COLUMNS).eq('user_id',uid).maybeSingle();
   let state:AccountCharacterState='available';
   if(res.error&&missingSchema(res.error)){state='unavailable';res=await backend.from('higher_selves').select(LEGACY_COLUMNS).eq('user_id',uid).maybeSingle()}
   if(!live())return;
   if(res.error){setError(res.error.message);setLoading(false);return}
   setSchema(state);
   const row=res.data as unknown as Record<string,unknown>|null;
   const account=state==='available'?characterFromRow(row):null;setSaved(account);
   const style=readStyle(uid);
   // Reload on a new device: with consent, an empty device adopts the account character. A local choice is never overwritten silently.
   if(account&&readConsent(uid)){if(!readCharacter(uid).body)restore(uid,account.record);if(account.eyeColor&&!localStorage.getItem(styleKey(uid)))style.eyeColor=account.eyeColor as typeof style.eyeColor}
   if(row&&validateSelf(row as unknown as HigherSelf))setValue({...row as unknown as HigherSelf,style});
   setLoading(false);
  })().catch(e=>{if(live()){setError(e instanceof Error?e.message:'Account unavailable');setLoading(false)}});
  return()=>{loads.current.cancel()};
 },[uid,restore]);

 function setConsent(on:boolean){if(!uid)return;writeConsent(uid,on);setConsentState(on)}

 async function save(next:HigherSelf){
  const clean={...next,name:next.name.trim(),style:normalizeStyle(next.style)};
  if(!validateSelf(clean))throw Error('Enter a name and valid colors.');
  if(!backend){localStorage.setItem(STORAGE,JSON.stringify(clean));setValue(clean);return}
  if(!uid)throw Error('Sign in to save your Higher Self.');
  const ticket=saves.current.begin(uid);const {style,...accountFields}=clean;
  // Without consent the character columns are left untouched, so another device's synced copy is never wiped here.
  const character=consent&&schema==='available'?accountCharacterRow(readCharacter(uid),style.eyeColor):{};
  const {error}=await backend.from('higher_selves').upsert({user_id:uid,...accountFields,...character});
  if(!saves.current.live(ticket,current.current))throw Error('Account changed before saving finished; nothing was applied to this account.');
  if(error)throw Error(error.message);
  if('stock_body' in character)setSaved(characterFromRow(character));
  try{localStorage.setItem(styleKey(uid),JSON.stringify(style))}catch{setValue(clean);throw Error('Account details saved; device appearance storage unavailable.')}
  setValue(clean);
 }

 // Withdrawing consent removes the account copy; the device copy stays.
 async function removeAccountCharacter(){
  if(!backend||!uid||schema!=='available')return;
  const ticket=saves.current.begin(uid);
  const {error}=await backend.from('higher_selves').update(clearedCharacterRow).eq('user_id',uid);
  if(!saves.current.live(ticket,current.current))throw Error('Account changed before removal finished.');
  if(error)throw Error(error.message);
  writeConsent(uid,false);setConsentState(false);setSaved(null);
 }

 // Explicit: bring the account copy onto this device, replacing the local choice.
 function adoptAccountCharacter(){if(uid&&saved)restore(uid,saved.record)}

 return {value,setValue,loading,error,save,connected:Boolean(backend),signedIn:Boolean(uid),
  accountCharacter:{state:schema,consent,setConsent,saved,removeAccountCharacter,adoptAccountCharacter}};
}
