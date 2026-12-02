import {describe,it,expect} from 'vitest';
import {canRequestShared,nextPracticeGoal,directionTo} from '../src/lib/playground/game-start';
import {decodeCampaign} from '../src/lib/playground/sanctuary-campaign';
import {activities} from '../src/lib/playground/world-activities';
import {accountReturn} from '../src/lib/playground/member-dashboard';
describe('game arrival and objectives',()=>{
 it('requires sign-in, configured beta and explicit consent',()=>{for(const a of [false,true])for(const b of [false,true])for(const c of [false,true])expect(canRequestShared(a,b,c)).toBe(a&&b&&c)});
 it('has an allowlisted login return',()=>{expect(accountReturn('?next=play')).toBe('/world-portal');expect(accountReturn('?next=https://elsewhere.example')).toBe('/account')});
 it('derives next objective from actual garden and activity progress',()=>{const c=decodeCampaign(null);expect(nextPracticeGoal(c).title).toBe('Plant your next seed');c.garden.north=1;expect(nextPracticeGoal(c).title).toBe('Water your next plot');c.garden={north:2,middle:2,south:2};expect(nextPracticeGoal(c).kind).toBe('activity');for(const a of activities)c.activities[a.id]={round:a.rounds.length,attempts:a.rounds.length,complete:true,feedback:''};expect(nextPracticeGoal(c).kind).toBe('complete')});
 it('gives direction without moving player or granting rewards',()=>{expect(directionTo(0,0,{x:-7,z:1})).toBe('Head west');expect(directionTo(0,0,{x:0,z:-3})).toBe('Head north');expect(directionTo(0,0,{x:0,z:0})).toBe('You are nearby');expect(directionTo(NaN,0,{x:0,z:0})).toBe('Find the marked location')});
});
