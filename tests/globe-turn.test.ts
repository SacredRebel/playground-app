import {describe,it,expect} from 'vitest';
import {turnFactor,openingLeft,OPENING,IDLE_MS,RAMP_MS} from '../src/lib/playground/globe/turn';
const base={enabled:true,still:false,idleMs:Infinity,distance:10,restDistance:10};
describe('globe turn',()=>{
 it('opens gently: all of the way left at the start, less each moment, none at the end',()=>{expect(openingLeft(0)).toBe(1);expect(openingLeft(1)).toBeGreaterThan(openingLeft(2));expect(openingLeft(OPENING.seconds)).toBe(0);expect(openingLeft(99)).toBe(0)});
 it('turns at first load and at rest, at the default distance',()=>{expect(turnFactor(base)).toBe(1)});
 it('stops the instant the person touches it',()=>{expect(turnFactor({...base,idleMs:0})).toBe(0);expect(turnFactor({...base,idleMs:IDLE_MS-1})).toBe(0)});
 it('resumes slowly after 20 s idle',()=>{expect(turnFactor({...base,idleMs:IDLE_MS+RAMP_MS/2})).toBeCloseTo(.5);expect(turnFactor({...base,idleMs:IDLE_MS+RAMP_MS})).toBe(1)});
 it('stays still while zoomed in, when switched off or when the page asks for stillness',()=>{expect(turnFactor({...base,distance:8})).toBe(0);expect(turnFactor({...base,enabled:false})).toBe(0);expect(turnFactor({...base,still:true})).toBe(0)});
});
