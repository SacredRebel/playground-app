import type {PlaygroundAdapter,MissionDetail,MissionRef,Filters,MissionSummary} from '../../../docs/missions/adapter-contract.v1';
import type {Page,MissionInstance,EvidenceRef,Progress,RewardView} from '../../../docs/missions/adapter-contract.v1';
export interface QuestTransport {call<T>(method:string,args:Record<string,unknown>):Promise<T>;contractVersion:1;available:boolean}
// Transport must be authenticated by a real conductor bridge. No direct remote socket or synthetic data.
export class HolochainAdapter implements PlaygroundAdapter{
 constructor(private transport:QuestTransport){if(!transport.available||transport.contractVersion!==1)throw Error('Compatible quests zome unavailable')}
 listMissions(filters:Filters){return this.transport.call<Page<MissionSummary>>('list_missions',{filters})}
 getMission(ref:MissionRef){return this.transport.call<MissionDetail>('get_mission',{ref})}
 getMyMissions(cursor?:string){return this.transport.call<Page<MissionInstance>>('my_missions',{cursor})}
 acceptMission(ref:MissionRef,idempotencyKey:string){return this.transport.call<MissionInstance>('accept_mission',{ref,idempotencyKey})}
 submitEvidence(instanceId:string,expectedRevision:number,evidence:EvidenceRef[],idempotencyKey:string){return this.transport.call<MissionInstance>('submit_evidence',{instanceId,expectedRevision,evidence,idempotencyKey})}
 getProgress(){return this.transport.call<Progress>('get_progress',{})}
 getRewardStatus(instanceId:string){return this.transport.call<RewardView>('get_reward_status',{instanceId})}
}
