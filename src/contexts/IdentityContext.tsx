import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import type {Session} from '@supabase/supabase-js';
import {backend} from '../lib/playground/client';
import {useAvatar} from './AvatarContext';
export type Profile={id:string;display_name:string;avatar_url:string|null;region:string;public_opt_in:boolean};
type Identity={session:Session|null;profile:Profile|null;role:string|null;loading:boolean;error:string;refresh:()=>Promise<void>;saveAvatar:(url:string|null)=>Promise<void>};
const Context=createContext<Identity|undefined>(undefined);
export function IdentityProvider({children}:{children:ReactNode}){
 const [session,setSession]=useState<Session|null>(null),[profile,setProfile]=useState<Profile|null>(null),[role,setRole]=useState<string|null>(null),[loading,setLoading]=useState(Boolean(backend)),[error,setError]=useState('');
 const activeId=useRef<string|null>(null);
 const {setCurrentAvatar}=useAvatar();
 useEffect(()=>{if(!backend)return;let mounted=true;const {data:{subscription}}=backend.auth.onAuthStateChange((_event,s)=>{if(!mounted)return;const next=s?.user.id??null;if(activeId.current!==next){activeId.current=next;setProfile(null);setRole(null);setCurrentAvatar(null);setLoading(Boolean(s))}setSession(s);if(!s)setLoading(false)});return()=>{mounted=false;subscription.unsubscribe()}},[setCurrentAvatar]);
 async function refresh(){const uid=activeId.current;if(!backend||!uid)return;const [p,r]=await Promise.all([backend.from('profiles').select('id,display_name,avatar_url,region,public_opt_in').eq('id',uid).maybeSingle(),backend.from('roles').select('role').eq('user_id',uid).maybeSingle()]);if(activeId.current!==uid)return;if(p.error||r.error){setError(p.error?.message||r.error?.message||'Profile unavailable');setProfile(null);setRole(null)}else{setError('');setProfile(p.data);setRole(r.data?.role??'participant')}setLoading(false)}
 useEffect(()=>{void refresh()},[session?.user.id]);
 async function saveAvatar(url:string|null){if(!backend||!session)throw Error('Sign in first');if(url!==null&&!/^https:\/\/api\.dicebear\.com\/9\.x\/[a-z0-9-]+\/svg\?/.test(url))throw Error('Only supported DiceBear avatars may be saved');const {error}=await backend.from('profiles').upsert({id:session.user.id,avatar_url:url});if(error)throw error;await refresh()}
 return <Context.Provider value={{session,profile,role,loading,error,refresh,saveAvatar}}>{children}</Context.Provider>
}
export function useIdentity(){const v=useContext(Context);if(!v)throw Error('IdentityProvider missing');return v}
