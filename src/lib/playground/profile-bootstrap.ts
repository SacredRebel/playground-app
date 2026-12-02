import type {SupabaseClient} from '@supabase/supabase-js';
// A confirmed session bootstraps an empty private profile on first app load.
// Never overwrite an existing profile or accept role/visibility from user metadata.
export async function ensureOwnProfile(client:SupabaseClient,uid:string){
 const read=()=>client.from('profiles').select('id,display_name,avatar_url,region,public_opt_in').eq('id',uid).maybeSingle();
 const existing=await read();
 if(existing.error||existing.data)return existing;
 const created=await client.from('profiles').upsert({id:uid},{onConflict:'id',ignoreDuplicates:true});
 if(created.error)return {...existing,error:created.error};
 return read();
}
