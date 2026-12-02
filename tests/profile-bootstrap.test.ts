import {describe,it,expect,vi} from 'vitest';
import type {SupabaseClient} from '@supabase/supabase-js';
import {ensureOwnProfile} from '../src/lib/playground/profile-bootstrap';
const id='fixture-user';
function client(reads:unknown[],write:unknown={error:null}){
 const maybeSingle=vi.fn();for(const r of reads)maybeSingle.mockResolvedValueOnce(r);
 const eq=vi.fn().mockReturnValue({maybeSingle});
 const select=vi.fn().mockReturnValue({eq});
 const upsert=vi.fn().mockResolvedValue(write);
 const from=vi.fn().mockReturnValue({select,upsert});
 return {api:{from} as unknown as SupabaseClient,upsert,eq};
}
describe('private first-login profile bootstrap',()=>{
 it('creates only id, never overwrites defaults or another tab',async()=>{
  const profile={id,display_name:'',public_opt_in:false};
  const c=client([{data:null,error:null},{data:profile,error:null}]);
  expect((await ensureOwnProfile(c.api,id)).data).toEqual(profile);
  expect(c.upsert).toHaveBeenCalledWith({id},{onConflict:'id',ignoreDuplicates:true});
  expect(c.eq).toHaveBeenCalledWith('id',id);
 });
 it('preserves a returning account',async()=>{
  const existing={id,display_name:'Existing',public_opt_in:true};
  const c=client([{data:existing,error:null}]);
  expect((await ensureOwnProfile(c.api,id)).data).toEqual(existing);expect(c.upsert).not.toHaveBeenCalled();
 });
 it('fails closed on read or write denial',async()=>{
  const denied={message:'denied'};
  const a=client([{data:null,error:denied}]);
  expect((await ensureOwnProfile(a.api,id)).error).toEqual(denied);expect(a.upsert).not.toHaveBeenCalled();
  const b=client([{data:null,error:null}],{error:denied});
  expect((await ensureOwnProfile(b.api,id)).error).toEqual(denied);
 });
});
