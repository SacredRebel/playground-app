import {describe,it,expect} from 'vitest';
import {isPanel,notifyCharacterSaved,PANEL_PARENTS} from '../src/lib/playground/panel';

describe('bare panel mode',()=>{
 it('is on only for the character and wallet pages with ?panel=1',()=>{
  expect(isPanel('/avatar','?panel=1')).toBe(true);
  expect(isPanel('/wallet','?x=2&panel=1')).toBe(true);
  expect(isPanel('/avatar','')).toBe(false);
  expect(isPanel('/avatar','?panel=0')).toBe(false);
  expect(isPanel('/settings','?panel=1')).toBe(false);
 });
 it('tells only allow-listed parents, with no personal data',()=>{
  expect(PANEL_PARENTS).not.toContain('*');
  const sent:[unknown,string][]=[];
  const parent={postMessage:(m:unknown,o:string)=>sent.push([m,o])};
  notifyCharacterSaved({parent} as unknown as Window);
  expect(sent.map(s=>s[1])).toEqual(PANEL_PARENTS);
  for(const [m] of sent)expect(m).toEqual({source:'playground',type:'character-saved'});
 });
 it('sends nothing when not framed',()=>{
  const w={} as {parent:unknown};w.parent=w;
  expect(()=>notifyCharacterSaved(w as unknown as Window)).not.toThrow();
 });
});
