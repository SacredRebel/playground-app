import {describe,it,expect} from 'vitest';
import {initialDraft} from '../src/lib/playground/world-builder';
import {parseAccountWorld,planWorldSave} from '../src/lib/playground/world-draft-concurrency';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',uid='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',stamp='2026-12-06T00:00:00.123456+00:00';
const row={id,owner_id:uid,layout:initialDraft,updated_at:stamp};
const saved={id,layout:initialDraft,updatedAt:stamp};
describe('creator draft revision plan',()=>{
 it('retains server timestamp precision',()=>expect(parseAccountWorld(row,uid)).toEqual(saved));
 it('rejects foreign owner',()=>expect(parseAccountWorld({...row,owner_id:id},uid)).toBeNull());
 it('rejects malformed revision',()=>expect(parseAccountWorld({...row,updated_at:'bad'},uid)).toBeNull());
 it('creates only absent UUID',()=>expect(planWorldSave(id,initialDraft,null,[])).toMatchObject({kind:'create',id,expected:null}));
 it('device copy cannot overwrite account copy',()=>expect(planWorldSave(id,initialDraft,null,[saved])).toEqual({kind:'conflict'}));
 it('opens exact server revision',()=>expect(planWorldSave(id,initialDraft,stamp,[saved])).toMatchObject({kind:'update',expected:stamp}));
 it('stale revision cannot overwrite newer save',()=>expect(planWorldSave(id,initialDraft,stamp,[{...saved,updatedAt:'2026-12-06T00:00:01+00:00'}])).toEqual({kind:'conflict'}));
 it('deleted copy cannot be silently recreated',()=>expect(planWorldSave(id,initialDraft,stamp,[])).toEqual({kind:'conflict'}));
 it('unavailable storage is not an empty library',()=>expect(planWorldSave(id,initialDraft,null,null)).toEqual({kind:'recovery'}));
});
