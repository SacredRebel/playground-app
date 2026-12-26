import {describe,expect,it} from 'vitest';
import {BREATH,idleLife,rowAt} from '../src/character/idle-life';
import {higherSelfClips} from '../src/character/higher-self-motion.mjs';

describe('a standing person is alive',()=>{
  const moments=Array.from({length:600},(_,i)=>idleLife(i*.1));
  it('breathes and blinks in the time of the Idle movement',()=>{
    const idle=(higherSelfClips as {name:string;duration:number;face?:(t:number)=>Record<string,number>}[]).find(c=>c.name==='Idle')!;
    expect(BREATH).toBe(idle.duration);
    for(let t=0;t<BREATH;t+=.05)expect(idleLife(t).lid>0).toBe((idle.face!(t).eyeBlinkLeft??0)>0);
  });
  it('looks to both sides, and looks at you most of the time',()=>{
    expect(Math.max(...moments.map(m=>m.glance))).toBe(1);
    expect(Math.min(...moments.map(m=>m.glance))).toBe(-1);
    expect(moments.filter(m=>m.glance===0).length).toBeGreaterThan(moments.length/2);
  });
  it('keeps the feet on the ground and every row in order',()=>{
    for(const m of moments){
      expect(Math.abs(rowAt(604,m).dx)).toBeLessThan(.01);expect(Math.abs(rowAt(604,m).dy)).toBe(0);
      for(let y=0;y<640;y+=4)expect(rowAt(y+4,m).dy+4-rowAt(y,m).dy).toBeGreaterThan(3.5);
    }
  });
  it('moves by a few pixels, never a jump',()=>{
    for(let i=1;i<moments.length;i++)for(const y of [90,200,330]){
      expect(Math.abs(rowAt(y,moments[i]).dx)).toBeLessThan(6);
      expect(Math.abs(rowAt(y,moments[i]).dx-rowAt(y,moments[i-1]).dx)).toBeLessThan(.8);
    }
  });
  it('two people do not move as one',()=>expect(idleLife(2)).not.toEqual(idleLife(2,3.1)));
});
