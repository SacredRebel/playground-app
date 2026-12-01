import {describe,it,expect} from 'vitest';
import seed from '../docs/missions/mission-seed.v3.json';
describe('mission seed',()=>{it('preserves 200 unique drafts and zero token offers',()=>{expect(seed.missions).toHaveLength(200);expect(new Set(seed.missions.map(m=>m.id+':'+m.version)).size).toBe(200);expect(seed.missions.every(m=>m.status==='draft'&&m.rewardOfferId===null)).toBe(true)});it('has five specific pilots',()=>{const p=seed.missions.filter(m=>m.pilotCandidate);expect(p).toHaveLength(5);expect(p.every(m=>'steps' in m&&m.steps.length>=3)).toBe(true)})});
