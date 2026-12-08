import {describe,it,expect} from 'vitest';
import {chooseNextAction,type NextActionInput} from '../src/lib/playground/next-action';
import {menu} from '../src/lib/playground/navigation';
const base:NextActionInput={signedIn:true,connected:true,characterLoading:false,characterError:false,characterNamed:true,activeMissionCount:0,missionsUnavailable:false,membershipsLoading:false,membershipsUnavailable:false,membershipCount:1};
describe('V12 next action',()=>{
 it('lets guests explore directly without persistence',()=>expect(chooseNextAction({...base,signedIn:false}).to).toBe('/enter/lemuria'));
 it('continues real active missions',()=>expect(chooseNextAction({...base,activeMissionCount:1}).to).toBe('/my-missions'));
 it('does not assume no missions on failure',()=>expect(chooseNextAction({...base,activeMissionCount:null,missionsUnavailable:true}).to).toBe('/my-missions'));
 it('does not infer missing character while loading',()=>expect(chooseNextAction({...base,characterLoading:true,characterNamed:false}).to).toBe('/explore'));
 it('offers character studio after a confirmed empty state',()=>expect(chooseNextAction({...base,characterNamed:false}).to).toBe('/avatar'));
 it('does not infer membership from a failed request',()=>expect(chooseNextAction({...base,membershipCount:0,membershipsUnavailable:true}).reason).toContain('not confirmed'));
 it('offers a new mission when existing prerequisites are ready',()=>expect(chooseNextAction(base).to).toBe('/missions'));
 it('does not recommend writes when services are unavailable',()=>expect(chooseNextAction({...base,connected:false}).to).toBe('/explore'));
});
describe('V12 intentions',()=>{
 it('groups the menu in five intentions and keeps unique destinations',()=>{
 const groups=menu('participant',false);
 expect(groups.slice(0,5).map(g=>g.label)).toEqual(['HOME','EXPLORE','CONTRIBUTE','CREATE','EVOLVE']);
 const paths=groups.flatMap(g=>g.items.map(i=>i.path));
 expect(new Set(paths).size).toBe(paths.length);
 expect(paths).not.toContain('/wallet');expect(paths).not.toContain('/steward-review');
 });
 it('keeps existing role and finance gates',()=>{
 expect(menu('steward',true).flatMap(g=>g.items.map(i=>i.path))).toEqual(expect.arrayContaining(['/wallet','/steward-review']));
 });
});
