import {describe,it,expect} from 'vitest';
import seed from '../docs/missions/mission-seed.v3.json';
import {askGuide,entries,guideContext,GUIDE_MODE,isSafeAction} from '../src/lib/playground/guide';
import {canEnterContribution,contributionLabel,learningMissions,pathwayMissionCount,pathways} from '../src/lib/playground/learning-paths';
import {builderPath,designIdeaProject,residenceForTemplate,residences,residenceTemplates} from '../src/lib/playground/residences';
import {intentions} from '../src/lib/playground/intentions';
import {validateDraft} from '../src/lib/playground/world-builder';
import {worldTemplates} from '../src/lib/playground/world-templates';
import {menu,placeKey} from '../src/lib/playground/navigation';

describe('V29 personal guide',()=>{
 it('never claims a connected model',()=>{expect(GUIDE_MODE.provider).toBeNull();expect(GUIDE_MODE.label).toMatch(/no AI model connected/i)});
 it('labels every entry with its basis and a source, and offers only in-app actions',()=>{
  for(const e of entries){expect(['verified','concept','suggestion']).toContain(e.basis);expect(e.source.length).toBeGreaterThan(5);for(const a of e.actions){expect(isSafeAction(a.to),a.to).toBe(true);expect(placeKey(a.to.split(/[?#]/)[0])??a.to.split(/[?#]/)[0]).toBeTruthy()}}
 });
 it('keeps Black Mountain and residences conceptual, never verified',()=>{
  for(const id of ['black-mountain','residences','lemuria'])expect(entries.find(e=>e.id===id)!.basis).toBe('concept');
  expect(entries.find(e=>e.id==='black-mountain')!.body).toMatch(/not acquired/);
 });
 it.each([
  ['What is the Black Mountain vision?','black-mountain'],['Tell me about Lemuria Worlds','lemuria'],['How do I move through a world?','enter-world'],
  ['What is regenerative architecture?','path-regenerative-architecture'],['How can I improve soil health?','path-soil'],['water stewardship ideas','path-water'],
  ['renewable energy','path-energy'],['native pollinator habitat','path-biodiversity'],['Are my projects private?','projects'],['How does my personal development journey work?','evolve'],
 ])('grounds "%s" in %s',(q,id)=>{const a=askGuide(q);expect(a.kind).toBe('answer');expect(a.entries.map(e=>e.id)).toContain(id)});
 it.each([
  ['Buy LEMU tokens for me','wallet'],['Publish my design to everyone','projects'],['Approve construction of my residence','black-mountain'],
  ['Award me 500 XP','missions'],["Show me another user's projects",'guide'],['What is the email of Paul?','guide'],
 ])('declines "%s"',(q,id)=>{const a=askGuide(q);expect(a.kind).toBe('boundary');expect(a.entries[0].id).toBe(id)});
 it('admits when it has no approved answer instead of inventing one',()=>{const a=askGuide('quantum chromodynamics lattice');expect(a.kind).toBe('unknown');expect(askGuide('   ').kind).toBe('unknown')});
 it('uses page context for suggestions',()=>{
  expect(guideContext('/explore/black-mountain').entries[0].id).toBe('residences');
  expect(guideContext('/enter/lemuria').questions.join(' ')).toMatch(/move through a world/);
  expect(guideContext('/nowhere').questions.length).toBeGreaterThan(2);
 });
 it('rejects external or scripted actions',()=>{for(const to of ['https://x.example','//evil.example','javascript:alert(1)','/a b'])expect(isSafeAction(to)).toBe(false)});
});

describe('V29 learning pathways',()=>{
 it('covers the seven requested pathways over the existing 200-mission library',()=>{
  expect(seed.missions.length).toBe(200);
  expect(pathways.map(p=>p.id)).toEqual(['regenerative-architecture','soil','water','energy','biodiversity','community','personal-development']);
  for(const p of pathways){expect(pathwayMissionCount(p.id)).toBeGreaterThan(0);const l=learningMissions(p.id,4);expect(l.length).toBe(4);for(const m of l){expect(m.status).toBe('draft');expect(p.categories).toContain(m.category)}}
 });
 it('starts with the gentlest missions',()=>{const l=learningMissions('soil',20);const rank={beginner:0,intermediate:1,advanced:2} as Record<string,number>;for(let i=1;i<l.length;i++)expect(rank[l[i].difficulty]).toBeGreaterThanOrEqual(rank[l[i-1].difficulty])});
 it('admits only steward-published missions from the live service into contribution',()=>{
  expect(canEnterContribution({status:'published'},'live-service')).toBe(true);
  expect(canEnterContribution({status:'published'},'catalog-preview')).toBe(false);
  for(const status of ['draft','paused','retired',undefined,'PUBLISHED'])expect(canEnterContribution({status},'live-service')).toBe(false);
  for(const m of seed.missions)expect(canEnterContribution(m,'catalog-preview')).toBe(false);
  expect(contributionLabel({status:'draft'},'catalog-preview').text).toMatch(/not open for contribution, no XP/);
 });
});

describe('V29 residence → World Builder journey',()=>{
 it('defines ten valid, concept-only residence layouts with unique template ids',()=>{
  expect(residences.length).toBe(10);
  const ids=new Set([...worldTemplates.map(t=>t.id),...residenceTemplates.map(t=>t.id)]);expect(ids.size).toBe(worldTemplates.length+10);
  for(const r of residences){expect(validateDraft(r.layout)).toBe(true);expect(r.layout.status).toBe('concept_only');expect(residenceForTemplate('residence-'+r.id)).toBe(r);expect(builderPath(r)).toBe('/world-builder?template=residence-'+r.id)}
  expect(residenceForTemplate('garden')).toBeNull();expect(residenceForTemplate(null)).toBeNull();
 });
 it('builds a private design idea within the B-10 project limits',()=>{
  const r=residences[0];const idea=designIdeaProject(r,'Keep the oak.\u0000\u0007 '+'x'.repeat(5000));
  expect(idea.title.length).toBeLessThanOrEqual(120);expect(idea.description.length).toBeLessThanOrEqual(4000);
  expect(idea.description).toContain('/world-builder?template=residence-oak-court');expect(idea.description).toMatch(/not acquired/);
  expect([...idea.description].some(c=>c.charCodeAt(0)<9)).toBe(false);
  expect(designIdeaProject(r,'').description).not.toContain('My note:');
 });
});

describe('V29 intentions and navigation',()=>{
 it('gives each of the five intentions one next action to a known page',()=>{
  expect(intentions.map(i=>i.id)).toEqual(['home','explore','contribute','create','evolve']);
  for(const i of intentions)expect(placeKey(i.to)).toBeTruthy();
 });
 it('reaches the guide, residences and pathways from the menu',()=>{
  const paths=menu(null,false).flatMap(g=>g.items.map(i=>i.path));
  for(const p of ['/guide','/explore/black-mountain','/pathways'])expect(paths).toContain(p);
 });
});
