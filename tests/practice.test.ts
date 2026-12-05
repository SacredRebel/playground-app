import {describe,it,expect} from 'vitest';
import {cleanMinutes,localDate} from '../src/lib/playground/practice';
describe('daily practice',()=>{
 it('dates a check-in in local time and keeps minutes inside the stored limits',()=>{
  expect(localDate(new Date(2026,0,5,23,59))).toBe('2026-01-05');
  expect([cleanMinutes(-3),cleanMinutes(20.4),cleanMinutes(9999),cleanMinutes(NaN)]).toEqual([0,20,1440,0]);
 });
});
