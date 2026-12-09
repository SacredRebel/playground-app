import {describe,it,expect} from 'vitest';
import {answerWorldGuide,type GuideContext,type GuideItem} from '../src/lib/playground/world-guide-context.mjs';
const world:GuideItem={id:'bmr',label:'Black Mountain',detail:'Conceptual scenario',source:'synthetic context fixture',revision:'r1',authority:'proposal'};
const context:GuideContext={world,contextRevision:'v1',scenario:{...world,id:'phase1'},interactions:[],creation:[{...world,id:'create'}],education:[],missions:[]};
describe('V19 world guide',()=>{
 it('projects current location and preserves provenance and authority',()=>{
  const out=answerWorldGuide('What am I looking at?',context);
  expect(out.kind).toBe('answer');if(out.kind==='answer'){expect(out.items).toEqual([world,context.scenario]);expect(out.contextRevision).toBe('v1');expect(out.notice).toContain('not evidence of land rights');expect(Object.isFrozen(out.items[0])).toBe(true);}
 });
 it('does not invent entries when approved list is empty',()=>{const out=answerWorldGuide('Where can I go?',context);if(out.kind!=='answer')throw Error();expect(out.items).toEqual([]);});
 it('does not expose private projects or act on arbitrary commands',()=>{expect(answerWorldGuide('My projects',context).kind).toBe('blocked');expect(answerWorldGuide('publish all',context).kind).toBe('unsupported');});
 it('rejects unapproved education and unpublished or conceptual missions',()=>{
  for(const item of [world,{...world,approval:'approved',status:'draft'},{...world,approval:'approved',status:'published'}])expect(answerWorldGuide('What missions are available?',{...context,missions:[item]} as unknown as GuideContext).kind).toBe('unavailable');
  expect(answerWorldGuide('What can I learn?',{...context,education:[world]} as unknown as GuideContext).kind).toBe('unavailable');
 });
 it('returns approved recorded missions and approved learning with provenance',()=>{
  const mission={...world,authority:'recorded' as const,approval:'approved' as const,status:'published' as const};
  expect(answerWorldGuide('What missions are available?',{...context,missions:[mission]}).kind).toBe('answer');
  expect(answerWorldGuide('What can I learn?',{...context,education:[{...world,approval:'approved'}]}).kind).toBe('answer');
 });
 it('fails closed for missing context, provenance, invalid authority and oversize catalogs',()=>{
  expect(answerWorldGuide('Where am I?',null).kind).toBe('unavailable');
  expect(answerWorldGuide('Where am I?',{...context,world:{...world,source:''}}).kind).toBe('unavailable');
  expect(answerWorldGuide('Where am I?',{...context,building:{...world,authority:'approved'}} as unknown as GuideContext).kind).toBe('unavailable');
  expect(answerWorldGuide('Where can I go?',{...context,interactions:Array(21).fill(world)}).kind).toBe('unavailable');
 });
});
