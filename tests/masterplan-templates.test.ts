import {describe,it,expect} from 'vitest';
import plan from '../src/data/bmr-masterplan.v1.json';
import bmrWorld from '../src/data/future-earth-world.v1.json';
import {validateDraft} from '../src/lib/playground/world-builder';
import {regions} from '../src/lib/playground/global-world';
import {bmrPhaseTemplate,builderLink,futureEarthTemplate,linkedTemplates,resolveTemplate,zoneKind} from '../src/lib/playground/masterplan-templates';

describe('Future Earth and Black Mountain masterplan in the World Builder',()=>{
 it('derives one valid concept layout per masterplan phase from the source portals',()=>{
  for(const ph of plan.phases){const t=bmrPhaseTemplate(ph.number)!;expect(validateDraft(t.layout)).toBe(true);expect(t.layout.status).toBe('concept_only');expect(t.disclaimer).toBe(plan.disclaimer);
   const expected=bmrWorld.portals.filter(p=>p.modelPhase<=ph.number).map(p=>'bmr-'+p.id).sort();expect(t.layout.pieces.map(p=>p.id).sort()).toEqual(expected)}
  expect(bmrPhaseTemplate(9)).toBeNull();
 });
 it('grows monotonically across phases and maps every zone to a kit piece',()=>{
  const n=plan.phases.map(p=>bmrPhaseTemplate(p.number)!.layout.pieces.length);expect(n).toEqual([...n].sort((a,b)=>a-b));expect(n[n.length-1]).toBe(bmrWorld.portals.length);
  for(const p of bmrWorld.portals)expect(zoneKind[p.id]).toBeDefined();
  const pieces=bmrPhaseTemplate(3)!.layout.pieces;for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++)expect(Math.hypot(pieces[i].x-pieces[j].x,pieces[i].z-pieces[j].z)).toBeGreaterThan(2);
 });
 it('offers a Future Earth layout for every region, virtual-only for Antarctica',()=>{
  for(const r of regions){const t=futureEarthTemplate(r.id)!;expect(validateDraft(t.layout)).toBe(true);expect(t.name).toContain(r.label)}
  expect(futureEarthTemplate('antarctica')!.layout.pieces).toHaveLength(2);expect(futureEarthTemplate('antarctica')!.disclaimer).toMatch(/Virtual/);expect(futureEarthTemplate('atlantis')).toBeNull();
 });
 it('resolves existing, masterplan and Future Earth template ids through one lookup',()=>{
  expect(resolveTemplate('village')!.source).toBe('lemuria');expect(resolveTemplate('bmr-phase-2')!.source).toBe('bmr-masterplan');expect(resolveTemplate('future-earth-asia')!.source).toBe('future-earth');
  expect(resolveTemplate('future-earth-nowhere')).toBeNull();expect(resolveTemplate(null)).toBeNull();expect(resolveTemplate('bmr-phase-x')).toBeNull();
  expect(new Set(linkedTemplates.map(t=>t.id)).size).toBe(linkedTemplates.length);expect(builderLink('bmr-phase-1',true)).toBe('/world-builder?template=bmr-phase-1&mode=walk');
 });
});
