import {describe, it, expect} from 'vitest';
import catalog from '../docs/missions/mission-seed.v3.json';
import worlds from '../src/data/seven-worlds.v1.json';
import {worldPaths, domains, activityFor, catalogMission, pipeline, preparationChecks, fieldPacket, siteCheck, missionModes, pathFor, allActivities} from '../src/lib/playground/regenerative-bridge';
import {regenerationActivities} from '../src/lib/playground/regeneration-activities';
import {chooseActivity, startActivity} from '../src/lib/playground/world-activities';
import {landPermissions, onSiteAllowed} from '../src/lib/playground/land-permissions';

const allTrue = preparationChecks.map(() => true);

describe('regenerative bridge: seven worlds to real missions', () => {
  it('gives each of the seven worlds exactly one learning path and covers every domain', () => {
    expect(worlds.worlds).toHaveLength(7);
    expect(new Set(worldPaths.map((p) => p.worldId))).toEqual(new Set(worlds.worlds.map((w) => w.id)));
    expect(new Set(worldPaths.map((p) => p.domain))).toEqual(new Set(domains));
  });

  it('links only existing, still-draft catalog missions and a playable activity', () => {
    for (const p of worldPaths) {
      expect(p.missions.length).toBeGreaterThanOrEqual(4);
      expect(new Set(p.missions.map((m) => m.id)).size).toBe(p.missions.length);
      for (const r of p.missions) {
        const m = catalogMission(r);
        expect(m, r.id).toBeDefined();
        expect(m!.status).toBe('draft');
        expect(m!.rewardMode).toBe('xp_only');
        expect(m!.tokenAmountBaseUnits).toBeNull();
      }
      const a = activityFor(p);
      expect(a, p.activityId).toBeDefined();
      expect(p.missions.some((m) => m.id === a!.missionId)).toBe(true);
    }
  });

  it('new learning activities are three rounds, each with exactly one correct choice, linked to catalog titles', () => {
    expect(regenerationActivities.map((a) => a.id)).toEqual(['restore', 'build', 'design']);
    expect(new Set(allActivities.map((a) => a.id)).size).toBe(allActivities.length);
    for (const a of regenerationActivities) {
      expect(a.rounds).toHaveLength(3);
      for (const r of a.rounds) expect(r.choices.filter((c) => c.correct)).toHaveLength(1);
      expect(catalog.missions.some((m) => m.id === a.missionId && m.title === a.missionTitle)).toBe(true);
      let s = startActivity();
      for (const r of a.rounds) s = chooseActivity(a, s, r.choices.findIndex((c) => c.correct));
      expect(s.complete).toBe(true);
    }
  });
});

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
  it('Black Mountain Ranch has no written permission, so on-site packets are refused', () => {
    expect(landPermissions.find((p) => p.siteId === 'black-mountain-ranch')?.status).toBe('not_granted');
    expect(onSiteAllowed('black-mountain-ranch')).toBe(false);
    expect(onSiteAllowed('unknown-site')).toBe(false);
    const r = {id: 'biodiversity-01', version: 1};
    expect(siteCheck(r, {kind: 'named', siteId: 'black-mountain-ranch'}).allowed).toBe(false);
    expect(() => fieldPacket(r, allTrue, {kind: 'named', siteId: 'black-mountain-ranch'})).toThrow(/not permitted/);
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

  it('reports remote missions and blocks on-site work for the ranch path', () => {
    const modes = missionModes(pathFor('black-mountain-ranch')!);
    expect(modes.every((m) => m.onWorldSite === false)).toBe(true);
    const learning = missionModes(pathFor('house-of-wisdom')!);
    expect(learning.some((m) => m.remote)).toBe(true);
    expect(learning.every((m) => m.onWorldSite === null)).toBe(true);
  });
});
