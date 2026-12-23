import {ProfileSummary} from '../components/profile/ProfileSummary';
import {accountReturn} from '../lib/playground/member-dashboard';
import {LEMURIA_JOIN_PATH,rememberJoinIntent,takeJoinIntent} from '../lib/playground/lemuria-membership';
import {EvolutionPanel} from '../components/spatial/EvolutionPanel';
import {useVerifiedProgress} from '../hooks/useVerifiedProgress';
import {MyCommunities} from '../components/community/CommunityParticipation';
import {MePage} from '../components/me/MePage';
import {lazy,useEffect,useState} from 'react';
import {backend} from '../lib/playground/client';
import {useIdentity} from '../contexts/IdentityContext';
import {linkProblem,signInProblem} from '../lib/playground/auth-messages';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {RowGroup,SettingRow,Card,Fold} from '../components/kit/Section';
import {CONTROL,Field} from '../components/kit/Field';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {MovedHere} from '../components/kit/Moved';
const Privacy=lazy(()=>import('./Privacy'));
const Connect=lazy(()=>import('./Connect'));
import {LoadingCards} from '../components/kit/Status';
export default function Account(){
 const locationState=useLocation();const returnPath=accountReturn(locationState.search);const {session,profile,role,loading,error,refresh,saveAvatar}=useIdentity();
 // On the way to join Lemuria: the sign-in link still returns to /account (already allowed), then this sends them on.
 const navigate=useNavigate();const joining=new URLSearchParams(locationState.search).get('next')==='join-lemuria';
 useEffect(()=>{if(joining)rememberJoinIntent()},[joining]);
 useEffect(()=>{if(session&&takeJoinIntent())navigate(LEMURIA_JOIN_PATH,{replace:true})},[session,navigate]);const {data:progress}=useVerifiedProgress();
 const [email,setEmail]=useState(''),[name,setName]=useState(''),[region,setRegion]=useState(''),[optIn,setOptIn]=useState(false),[notice,setNotice]=useState(()=>linkProblem(window.location.hash)),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState('');
 useEffect(()=>{setName(profile?.display_name??'');setRegion(profile?.region??'');setOptIn(profile?.public_opt_in??false);setConfirm('')},[profile,session?.user.id]);
 async function action(fn:()=>Promise<void>){setBusy(true);setNotice('');try{await fn()}catch(e){setNotice(e instanceof Error?e.message:String((e as {message?:string})?.message??'Request failed'))}finally{setBusy(false)}}
 async function save(){if(!backend||!session)return;const {error}=await backend.from('profiles').upsert({id:session.user.id,display_name:name.trim(),region:region.trim(),public_opt_in:optIn});if(error)throw error;await refresh();setNotice('Profile saved.')}
 async function remove(){if(!backend||!session||confirm!=='DELETE')return;const {error}=await backend.rpc('delete_my_account');if(error)throw error;await backend.auth.signOut({scope:'local'});setConfirm('');setNotice('Account and profile deleted.')}
 const summary=<><ProfileSummary/><Link to="/higher-self" className="inline-flex min-h-11 items-center underline">Create your Higher Self</Link></>;
 return <MePage emoji="🪪" eyebrow="Profile & ID · Your Playground identity" title="Profile" purpose="Choose how you appear and what you share. Map visibility is off by default.">
 {!backend?<><Card className="space-y-3"><p role="status">Preview mode — accounts are not connected. No profile data will be sent.</p><Button asChild><Link to="/higher-self">Create your Higher Self</Link></Button></Card><ProfileSummary/></>
 :loading?<LoadingCards count={2} label="Loading account…"/>
 :!session?<><Card><form className="max-w-md space-y-3" onSubmit={e=>{e.preventDefault();void action(async()=>{const {error}=await backend.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+returnPath}});if(error)throw Error(signInProblem(error));setNotice('Check your email for a sign-in link.')})}}>
   <Field id="account-email" label="Email"><Input id="account-email" className={CONTROL} type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></Field>
   <div className="flex flex-wrap gap-2"><Button disabled={busy}>Send sign-in link</Button><Button type="button" variant="outline" disabled={busy} onClick={()=>action(async()=>{const {error}=await backend.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+returnPath}});if(error)throw error})}>Continue with Google</Button></div>
   <p className="text-xs text-muted-foreground">Google requires the operator’s OAuth configuration.</p>
  </form></Card>{summary}</>
 :<>
  {/* Like a phone's settings: grouped rows with the current value on the right, each opening in place. */}
  <div className="max-w-2xl space-y-5">
   <RowGroup label="Account">
    <SettingRow label="Signed in as" value={<span className="break-all">{session.user.email}</span>}/>
    <SettingRow label="Role" value={role??'Unavailable'}/>
   </RowGroup>
   <RowGroup label="Your public profile" note={<>Only this display name can ever be public, and only if you turn on public discovery. Your character's name belongs to your character in <Link className="underline" to="/avatar">Character</Link> and is not part of this profile. The name in Settings is a note kept on this device.</>}>
    <SettingRow label="Display name" value={name.trim()||'Not set'}><Field id="display-name" label="Display name"><Input id="display-name" className={CONTROL} value={name} maxLength={80} autoComplete="nickname" onChange={e=>setName(e.target.value)}/></Field></SettingRow>
    <SettingRow label="Broad region" value={region.trim()||'Not set'}><Field id="region" label="Broad region (optional)"><Input id="region" className={CONTROL} value={region} maxLength={80} onChange={e=>setRegion(e.target.value)}/></Field></SettingRow>
    <SettingRow label="Public discovery" value={optIn?'On':'Off'}><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={optIn} onChange={e=>setOptIn(e.target.checked)}/>Opt in to future public profile discovery</label></SettingRow>
    <SettingRow label="Picture" value={profile?.avatar_url?<img referrerPolicy="no-referrer" src={profile.avatar_url} className="ml-auto h-8 w-8 rounded-full" alt="Saved profile avatar"/>:'None'}>
     <div className="flex flex-wrap gap-x-4 gap-y-2"><Link to="/avatar#portrait" className="inline-flex min-h-11 items-center underline">Choose an avatar in Avatar Studio, then Set as Profile</Link>{profile?.avatar_url&&<Button variant="outline" disabled={busy} onClick={()=>action(()=>saveAvatar(null))}>Remove saved avatar</Button>}</div>
    </SettingRow>
   </RowGroup>
   <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={()=>action(save)}>Save profile</Button><Button variant="outline" disabled={busy} onClick={()=>action(async()=>{const {error}=await backend.auth.signOut();if(error)throw error})}>Sign out</Button><Button asChild variant="ghost"><Link to="/dashboard">Open my dashboard</Link></Button></div>
  </div>
  {summary}<EvolutionPanel data={progress}/><MyCommunities/>
  <Fold title="Delete account" summary="Cannot be undone.">
   <p className="max-w-3xl text-sm">Permanently removes your Playground account, profile and role and revokes account sessions. Browser-local drafts are separate. Type DELETE to confirm.</p>
   <Input className={CONTROL+' max-w-md'} aria-label="Confirm account deletion" value={confirm} onChange={e=>setConfirm(e.target.value)}/>
   <Button variant="destructive" disabled={busy||confirm!=='DELETE'} onClick={()=>action(remove)}>Permanently delete my account</Button>
  </Fold>
 </>}
 <p role="status">{notice||error}</p><div className="space-y-3"><MovedHere id="privacy" title="Privacy and terms" emoji="🔐" detail="What Playground stores about you, and where"><Privacy/></MovedHere><MovedHere id="connect" title="Messages" emoji="💬" detail="Contacts and private messages, when they open"><Connect/></MovedHere></div></MePage>
}
