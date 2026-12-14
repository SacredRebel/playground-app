import {describe,it,expect} from 'vitest';
import {prepareSpatialProposal} from '../src/lib/playground/spatial-proposal.mjs';
const fixture={schema:1,kind:'local-design-proposal',authority:'proposal',property:'black-mountain',source_generated:'2026-12-08',source_sha256:'a'.repeat(64),scenario:'phase-1',object:{id:'estate-1',type:'estate_home',scenario:'phase-1'},object_scope:'snapshot-only; not a permanent registry reference',idea:'Compare courtyard options',created_at:'2026-12-08T21:00:00.000Z',status:'unsubmitted'};
describe('local spatial proposal preview',()=>{
 it('projects only conceptual text into existing private metadata',()=>{const v=prepareSpatialProposal(JSON.stringify(fixture));expect(v.kind).toBe('preview');if(v.kind==='preview'){expect(v.description).toContain('NOT independently verified');expect(v.description).toContain('estate-1');expect(v.title).toBe('Design proposal — black-mountain')}});
 it('supports scenario-only drafts',()=>expect(prepareSpatialProposal(JSON.stringify({...fixture,object:null})).kind).toBe('preview'));
 it.each([{authority:'verified'},{status:'published'},{schema:2},{source_sha256:'z'.repeat(64)},{geometry:{}},{created_at:'2026-02-30T21:00:00.000Z'},{source_generated:'2026-02-30'},{idea:'a'.repeat(1201)},{idea:'\u0000'},{scenario:'existing'},{object:{...fixture.object,geometry:{}}}])('rejects malformed or authority-expanding input %j',patch=>expect(prepareSpatialProposal(JSON.stringify({...fixture,...patch})).kind).toBe('invalid'));
 it('rejects oversized and malformed files',()=>{expect(prepareSpatialProposal('x'.repeat(16385)).kind).toBe('invalid');expect(prepareSpatialProposal('{').kind).toBe('invalid')});
});
