import assert from 'node:assert/strict';
import test from 'node:test';
import {practiceCompletion,applyPracticeCompletion} from '../src/lib/playground/lemuria-practice.mjs';
const shared = {done:['water'],keepsakes:['water']};
const save = () => ({progress:{activities:{garden:{round:2,attempts:3}}}});
test('requires a shared completion and a personal keepsake',()=>{
  for (const r of [null,{}, {done:['water']},{done:['water'],keepsakes:[]},{done:[],keepsakes:['water']}])
    assert.equal(practiceCompletion(r,'water'),null);
});
test('unknown and financial activity identifiers are denied',()=>{
  for (const a of ['token','ownership','__proto__','constructor','energy'])
    assert.equal(practiceCompletion({done:[a],keepsakes:[a]},a),null);
});
test('projection is simulation only, with a fixed practice key',()=>{
  assert.deepEqual(practiceCompletion({...shared,xp:999,owner:'other'},'water'),
    {mode:'simulation',activity:'water',progressKey:'coop-water',round:1,attempts:1});
});
test('immutable, idempotent and no change to another account save',()=>{
  const a=save(), b=save(), next=applyPracticeCompletion(a,shared,'water');
  assert.deepEqual(next.progress.activities['coop-water'],{round:1,attempts:1});
  assert.equal(a.progress.activities['coop-water'],undefined);
  assert.equal(b.progress.activities['coop-water'],undefined);
  assert.equal(applyPracticeCompletion(next,shared,'water'),next);
  assert.deepEqual(next.progress.activities.garden,{round:2,attempts:3});
});
test('nonparticipants do not receive a marker; bounded save capacity retained',()=>{
  const a=save(); assert.equal(applyPracticeCompletion(a,{done:['water'],keepsakes:[]},'water'),a);
  const full={progress:{activities:Object.fromEntries(Array.from({length:64},(_,i)=>['a'+i,{round:1,attempts:1}]))}};
  assert.equal(applyPracticeCompletion(full,shared,'water'),full);
});
