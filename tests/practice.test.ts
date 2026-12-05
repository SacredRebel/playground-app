import {describe,it,expect} from 'vitest';
import {cleanMinutes,localDate,accountPracticeAvailable,cleanCheckin,cleanGoal,localPracticeDate,parseDevicePractice,practiceKey,validPracticeDate} from '../src/lib/playground/practice';
const goal={goal_id:'00000000-0000-4000-8000-000000000000',title:'  Read  ',status:'active'};
const checkin={practice_date:'2026-12-05',completed:true,minutes:10,reflection:'Fixture'};
describe('personal practice device and account boundaries',()=>{
 it('uses the local calendar, validates actual calendar dates and database constraints',()=>{
  expect(localPracticeDate(new Date(2026,11,5,23,59))).toBe('2026-12-05');
  expect(validPracticeDate('2024-02-29')).toBe(true);expect(validPracticeDate('2026-02-29')).toBe(false);
  expect(validPracticeDate('1999-12-31')).toBe(false);
  expect(cleanGoal(goal)?.title).toBe('Read');expect(cleanGoal({...goal,title:'x'.repeat(121)})).toBeNull();
  expect(cleanCheckin(checkin)).toEqual(checkin);expect(cleanCheckin({...checkin,minutes:-1})).toBeNull();expect(cleanCheckin({...checkin,minutes:1.5})).toBeNull();
 });
 it('does not hydrate malformed data, strips unexpected fields and scopes guest separately',()=>{
  expect(practiceKey('guest')).not.toBe(practiceKey('account-a'));
  expect(parseDevicePractice('{')).toEqual({goals:[],checkins:{}});
  expect(parseDevicePractice(JSON.stringify({goals:[{...goal,user_id:'other'},goal,{title:'bad'}],checkins:{'2026-12-05':{...checkin,user_id:'other'},'2026-12-04':checkin}}))).toEqual({goals:[{...goal,title:'Read'}],checkins:{'2026-12-05':checkin}});
 });
 it('only allows loopback development or explicit owner configuration',()=>{
  expect(accountPracticeAvailable('http://127.0.0.1:54321','development',false)).toBe(true);
  expect(accountPracticeAvailable('https://example.com','production',false)).toBe(false);
  expect(accountPracticeAvailable('https://example.com','production',true)).toBe(true);
  expect(accountPracticeAvailable(undefined,'production',true)).toBe(false);
 });
});

describe('daily practice',()=>{
 it('dates a check-in in local time and keeps minutes inside the stored limits',()=>{
  expect(localDate(new Date(2026,0,5,23,59))).toBe('2026-01-05');
  expect([cleanMinutes(-3),cleanMinutes(20.4),cleanMinutes(9999),cleanMinutes(NaN)]).toEqual([0,20,1440,0]);
 });
});
