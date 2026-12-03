import {describe,it,expect} from 'vitest';
import catalog from '../docs/missions/mission-seed.v3.json';
import {pipeline,preparationChecks,fieldPacket,siteCheck} from '../src/lib/playground/mission-pipeline';
import {landPermissions,onSiteAllowed} from '../src/lib/playground/land-permissions';
const allTrue=preparationChecks.map(()=>true);
describe('field pipeline never self-verifies', () => {
  it('walks learn → prepare → awaiting activation for draft missions', () => {
    expect(pipeline({learned: false, preparation: allTrue, missionStatus: 'published', instanceState: null}).stage).toBe('learn');
    expect(pipeline({learned: true, preparation: [true, false, true, true, true], missionStatus: 'published', instanceState: null}).stage).toBe('prepare');
    expect(pipeline({learned: true, preparation: [true], missionStatus: 'published', instanceState: null}).stage).toBe('prepare');
    const draft = pipeline({learned: true, preparation: allTrue, missionStatus: 'draft', instanceState: null});
    expect(draft.stage).toBe('awaiting_activation');
    expect(draft.canAccept).toBe(false);
    expect(pipeline({learned: true, preparation: allTrue, missionStatus: null, instanceState: null}).next).toMatch(/unavailable/);
  });

  it('only a published mission can be accepted', () => {
    for (const s of ['draft', 'paused', 'retired'] as const)
      expect(pipeline({learned: true, preparation: allTrue, missionStatus: s, instanceState: null}).canAccept).toBe(false);
    expect(pipeline({learned: true, preparation: allTrue, missionStatus: 'published', instanceState: null}).canAccept).toBe(true);
  });

  it('server instance state decides review and verification, regardless of local learning', () => {
    const submitted = pipeline({learned: false, preparation: [], missionStatus: 'published', instanceState: 'submitted'});
    expect(submitted.stage).toBe('under_review');
    expect(submitted.verified).toBe(false);
    expect(pipeline({learned: true, preparation: allTrue, missionStatus: 'published', instanceState: 'needs_changes'}).stage).toBe('needs_changes');
    expect(pipeline({learned: true, preparation: allTrue, missionStatus: 'published', instanceState: 'rejected'}).verified).toBe(false);
    const ok = pipeline({learned: false, preparation: [], missionStatus: 'draft', instanceState: 'verified'});
    expect(ok.verified).toBe(true);
    expect(ok.canAccept).toBe(false);
    expect(() => pipeline({learned: true, preparation: allTrue, missionStatus: 'published', instanceState: 'bogus' as never})).toThrow();
  });
});

describe('field packet and land permission', () => {
  it('Unregistered sites have no written permission, so on-site packets are refused', () => {
    expect(landPermissions).toHaveLength(0);
    expect(onSiteAllowed('unregistered-proposal')).toBe(false);
    expect(onSiteAllowed('unknown-site')).toBe(false);
    const r = {id: 'biodiversity-01', version: 1};
    expect(siteCheck(r, {kind: 'named', siteId: 'unregistered-proposal'}).allowed).toBe(false);
    expect(() => fieldPacket(r, allTrue, {kind: 'named', siteId: 'unregistered-proposal'})).toThrow(/No permission record/);
  });

  it('builds a packet for any of the 200 missions from catalog text, labelled as self-reported', () => {
    for (const m of catalog.missions) {
      const p = fieldPacket({id: m.id, version: m.version}, allTrue, {kind: 'public'});
      expect(p.status).toBe('self_reported_preparation_only');
      expect(p.steps).toEqual(m.steps);
      expect(p.verification).toBe('independent_authorized_steward');
      expect(JSON.stringify(p)).not.toMatch(/latitude|longitude|LEMU|token/i);
    }
    expect(() => fieldPacket({id: 'soil-01', version: 1}, [true, true], {kind: 'own'})).toThrow();
    expect(() => fieldPacket({id: 'nope', version: 1}, allTrue, {kind: 'own'})).toThrow();
  });

});
