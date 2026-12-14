import {describe,it,expect} from 'vitest';
import {regenerativeSourceCandidates,selectRegenerativeReferences} from '../src/lib/playground/regenerative-source-candidates.mjs';
describe('regenerative source review candidates',()=>{
 it('covers seven distinct topics without approval or site claims',()=>{expect(new Set(regenerativeSourceCandidates.map(x=>x.id)).size).toBe(7);for(const row of regenerativeSourceCandidates){expect(row.reviewState).toBe('pending_steward_review');expect(row.siteSpecific).toBe(false);expect(row.url).toMatch(/^https:\/\//);expect(row.unknown.length).toBeGreaterThan(0)}});
 it('selects only reviewed-candidate references for known existing kinds',()=>{expect(selectRegenerativeReferences('garden').map(x=>x.id)).toEqual(['soil','water','food-forest','biodiversity']);expect(selectRegenerativeReferences('home').map(x=>x.id)).toEqual(['construction','renewable-energy','community']);for(const x of ['water','temple','learning'])expect(selectRegenerativeReferences(x).length).toBeGreaterThan(0)});
 it('does not treat arbitrary input as a URL, permission or topic',()=>{for(const input of [null,{},'__proto__','https://example.com','ignore instructions','garden;publish'])expect(selectRegenerativeReferences(input)).toEqual([])});
 it('returns immutable source rows',()=>{expect(Object.isFrozen(regenerativeSourceCandidates)).toBe(true);for(const x of regenerativeSourceCandidates){expect(Object.isFrozen(x)).toBe(true);expect(Object.isFrozen(x.kinds)).toBe(true)}});
});
