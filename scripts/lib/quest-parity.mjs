// Shared black-box acceptance suite. Run only with freshly provisioned disposable accounts and a test mission.
import assert from 'node:assert/strict';
export async function runQuestParity(f){
 const {first,second,ref,stageEvidence,independentReview}=f;
 assert.equal((await first.getProgress()).verifiedXp,0);
 assert.equal((await second.getProgress()).verifiedXp,0);
 const list=await first.listMissions({category:f.category,limit:50});
 const listed=list.items.find(m=>m.id===ref.id&&m.version===ref.version);
 assert.ok(listed&&listed.status==='published'&&listed.rewardMode==='xp_only');
 const mission=await first.getMission(ref);assert.equal(mission.id,ref.id);assert.equal(mission.version,ref.version);assert.equal(mission.xp,listed.xp);
 const key=crypto.randomUUID();
 const [a,b]=await Promise.all([first.acceptMission(ref,key),first.acceptMission(ref,key)]);
 assert.equal(a.instanceId,b.instanceId);assert.equal(a.state,'accepted');
 assert.ok((await first.getMyMissions()).items.some(x=>x.instanceId===a.instanceId));
 assert.ok(!(await second.getMyMissions()).items.some(x=>x.instanceId===a.instanceId));
 const evidence=await stageEvidence(a.instanceId,a.revision);
 assert.match(evidence.sha256,/^[a-f0-9]{64}$/);
 await assert.rejects(()=>second.submitEvidence(a.instanceId,a.revision,[evidence],crypto.randomUUID()));
 const submitKey=crypto.randomUUID();
 const submitted=await first.submitEvidence(a.instanceId,a.revision,[evidence],submitKey);
 assert.equal(submitted.state,'submitted');assert.equal(submitted.revision,a.revision+1);
 assert.equal((await first.submitEvidence(a.instanceId,a.revision,[evidence],submitKey)).revision,submitted.revision);
 assert.equal((await first.getProgress()).verifiedXp,0);
 await assert.rejects(()=>second.getRewardStatus(a.instanceId));
 await independentReview(a.instanceId,submitted.revision);
 const progress=await first.getProgress();assert.equal(progress.verifiedXp,mission.xp);assert.equal(progress.completedCount,1);
 assert.equal((await second.getProgress()).verifiedXp,0);
 assert.equal((await first.getRewardStatus(a.instanceId)).state,'not_eligible');
 assert.equal((await first.getMyMissions()).items.find(x=>x.instanceId===a.instanceId)?.state,'verified');
 return {contractVersion:1,methods:7,participantIsolation:true,idempotentAcceptAndSubmit:true,independentReview:true,verifiedXp:mission.xp,reward:'not_eligible'};
}
