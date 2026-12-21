import {useQuery,useQueryClient,useMutation} from '@tanstack/react-query';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {LEMURIA_ID,useDeviceMembership} from '../lib/playground/lemuria-membership';
export type Membership={id:string;name:string;status:string;device?:boolean};
// Whose device-held Lemuria membership applies: the signed-in account, or the preview build (no account service).
export function membershipOwner(uid:string|undefined){return uid??(backend?null:'preview')}
type Mission={id:string;version:number;title:string;expectedMinutes:number};
export function useMyCommunities(){
 const {session}=useIdentity();const uid=session?.user.id;const q=useQuery({queryKey:['my-communities',uid],enabled:Boolean(backend&&uid),retry:false,queryFn:async()=>{if(!backend||!uid)throw Error('Sign in first');const r=await backend.rpc('list_my_communities');if(r.error)throw Error(r.error.message);return r.data as Membership[]}});
 const device=useDeviceMembership(backend?null:'preview');const listed=uid?q.data??[]:[];
 const data=device&&!listed.some(m=>m.id===LEMURIA_ID)?[...listed,{id:LEMURIA_ID,name:'Lemuria',status:'online member · this device only',device:true}]:listed;
 return {data,loading:Boolean(uid&&q.isLoading),error:q.error?.message,retry:()=>void q.refetch(),connected:Boolean(backend),signedIn:Boolean(uid)};
}
export function useCommunityParticipation(id:string,enabled:boolean){
 const {session}=useIdentity();const uid=session?.user.id;const cache=useQueryClient();const memberships=useMyCommunities();const q=useQuery({queryKey:['community-missions',id],enabled:Boolean(enabled&&backend),retry:false,queryFn:async()=>{if(!backend)throw Error('Community service unavailable');const r=await backend.rpc('community_missions',{p_node:id});if(r.error)throw Error(r.error.message);return r.data as Mission[]}});
 const joined=memberships.data.some(m=>m.id===id);
 const linked=q.data??[];
 const progress=useQuery({queryKey:['my-linked-mission-states',uid,id,linked.map(m=>m.id+':'+m.version).join(',')],enabled:Boolean(enabled&&backend&&uid&&joined&&linked.length),retry:false,queryFn:async()=>{if(!backend||!uid)throw Error('Sign in first');const r=await backend.from('mission_instances').select('mission_id,version,state').eq('participant',uid).in('mission_id',linked.map(m=>m.id));if(r.error)throw Error(r.error.message);return r.data as {mission_id:string;version:number;state:string}[]}});
 const mutation=useMutation({mutationFn:async(join:boolean)=>{if(!backend||!uid||!enabled)throw Error('Verified community and sign-in required');const r=await backend.rpc(join?'join_community':'leave_community',{p_node:id});if(r.error)throw Error(r.error.message)},onSuccess:()=>cache.invalidateQueries({queryKey:['my-communities',uid]})});
 return {memberships,missions:q.data??[],loading:q.isLoading,error:q.error?.message,joined,personalProgress:joined&&uid?progress.data??[]:[],progressLoading:joined&&progress.isLoading,progressError:progress.error?.message,change:(join:boolean)=>mutation.mutate(join),busy:mutation.isPending,mutationError:mutation.error?.message};
}
