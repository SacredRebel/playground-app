import {describe,expect,it} from 'vitest';
import {draftProjectTasks} from '../src/lib/playground/project-planning';
describe('Local project planning',()=>{
 it('returns no suggestion for empty or NUL input',()=>expect(draftProjectTasks(' \0 ')).toEqual([]));
 it('offers a transparent three-step template for a goal',()=>{const s=draftProjectTasks('Design a private garden');expect(s).toHaveLength(3);expect(s.every(x=>x.description.includes('Design a private garden'))).toBe(true)});
 it('preserves explicitly supplied tasks, strips bullets and deduplicates',()=>expect(draftProjectTasks('1. Sketch a garden\n- Review water\n- Review water').map(t=>t.title)).toEqual(['Sketch a garden','Review water']));
 it('bounds suggestions and lengths',()=>{const s=draftProjectTasks(Array.from({length:12},(_,i)=>i+' '+ 'x'.repeat(180)).join('\n'));expect(s).toHaveLength(8);expect(s.every(x=>Array.from(x.title).length<=160&&Array.from(x.description).length<=4000)).toBe(true)});
});
