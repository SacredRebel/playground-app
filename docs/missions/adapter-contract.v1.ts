// Reference contract only. Not an existing deployed Playground API.
// Paul must map these operations to the real pinned SDK/Zome interface.
export type MissionState = "accepted"|"in_progress"|"submitted"|"under_review"|"needs_changes"|"verified"|"rejected"|"appealed"|"cancelled"|"expired";
export type RewardState = "not_eligible"|"pending"|"approved"|"reserved"|"prepared"|"submitted"|"finalized"|"failed"|"expired"|"cancelled";
export type MissionRef = {id:string;version:number};
export type MissionSummary = MissionRef & {title:string;category:string;difficulty:"beginner"|"intermediate"|"advanced";expectedMinutes:number;xp:number;status:"draft"|"published"|"paused"|"retired";rewardMode:"xp_only"|"proposed"|"funded";rewardOfferId:string|null};
export type MissionDetail = MissionSummary & {steps:string[];successCriteria:string;evidenceRequirements:string[];safetyNotes:string;requiredPermissions:string;accessibilityNotes:string;regionScope:string;regionCode?:string;capacity:number|null;endsAt:string|null};
export type MissionInstance = {instanceId:string;mission:MissionRef;state:MissionState;revision:number;updatedAt:string};
export type Progress = {verifiedXp:number;rank:string;badges:string[];completedCount:number;activeCount:number};
export type EvidenceRef = {evidenceId:string;sha256:string}; // private authorized evidence; no public URLs or sensitive raw payload
export type Page<T> = {items:T[];nextCursor:string|null};
export type Filters = {search?:string;category?:string;difficulty?:string;maxMinutes?:number;regionScope?:string;regionCode?:string;cursor?:string;limit?:number};
export type RewardView = {state:RewardState;offerId:string|null;approvedBaseUnits:string|null;mint:string|null;network:"devnet"|"mainnet-beta"|null;finalizedSignature:string|null};
export interface PlaygroundAdapter {
 listMissions(filters:Filters):Promise<Page<MissionSummary>>;
 getMission(ref:MissionRef):Promise<MissionDetail>;
 getMyMissions(cursor?:string):Promise<Page<MissionInstance>>;
 acceptMission(ref:MissionRef,idempotencyKey:string):Promise<MissionInstance>;
 submitEvidence(instanceId:string,expectedRevision:number,evidence:EvidenceRef[],idempotencyKey:string):Promise<MissionInstance>;
 getProgress():Promise<Progress>;
 getRewardStatus(instanceId:string):Promise<RewardView>;
}
export type VerifiedContributionEvent = {schemaVersion:1;eventId:string;mission:MissionRef;instanceId:string;participantId:string;reviewId:string;reviewerId:string;verifiedAt:string;evidenceDigest:string;policyVersion:string;xpAward:number;rewardOfferId:string|null};
// Only trusted server-to-server or verified Zome-origin attestation may create reward intake.
// Never trust a browser-provided VerifiedContributionEvent, XP, offer amount, owner or reviewer.
