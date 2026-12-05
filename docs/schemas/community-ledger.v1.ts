// B-08 candidate. Read-only account scope, no caller-supplied owner ID.
export type LedgerCursor = {beforeAt:string;beforeKey:string};
export type LedgerQuery = {p_limit?:number;p_before_at?:string|null;p_before_key?:string|null};
type Entry = {key:string;occurredAt:string};
export type LedgerSlot = 'head'|'body'|'hands'|'feet'|'companion'|'badge';
export type LedgerEntry = Entry & (
 | {kind:'membership';source:'community_memberships';nodeId:string;role:'member';name:string;status:string;verification:'membership_record'}
 | {kind:'contribution';source:'verified_contributions';instanceId:string;missionId:string;version:number;xpAward:number;verification:'independent_review'}
 | {kind:'mission';source:'mission_instances';instanceId:string;missionId:string;version:number;state:'accepted'|'submitted'|'needs_changes'|'verified'|'rejected'|'appealed';revision:number;verification:'independent_review'|'workflow_record'}
 | {kind:'inventory';source:'community_item_grants_v1';instanceId:string;itemId:string;name:string;slot:LedgerSlot;verification:'approved_item_reference'}
);
export type LedgerProgress = {verifiedXp:number;rank:string;badges:string[];skills:Record<string,number>;streak:number;distinctDays:number;completedCount:number;activeCount:number};
export type LedgerWallet =
 | {status:'unlinked';network:'devnet';holdingsStatus:'not_read'}
 | {status:'linked';network:'devnet';source:'wallet_links';address:string;verifiedAt:string;holdingsStatus:'not_read'};
export type CommunityLedgerV1 = {schemaVersion:1;platformRole:'participant'|'steward'|'admin'|null;progress:LedgerProgress;progressSource:'get_progress';items:LedgerEntry[];nextCursor:LedgerCursor|null;wallet:LedgerWallet;privatePractice:'excluded';simulatedAchievements:'excluded'};
// SQL RPC never performs network I/O. wallet-proof action:'ledger' enriches only
// the server-linked address using finalized devnet RPC reads, then rechecks RLS.
export type DevnetAmount =
 | {status:'read';source:'solana-devnet-rpc';baseUnits:string;decimals:number|null;slot:number;mint?:string}
 | {status:'unavailable';source:'solana-devnet-rpc';mint?:string};
export type LedgerHoldings = {sol:DevnetAmount;token:DevnetAmount|{status:'not_configured'};observedAt:string};
export type CommunityLedgerWithHoldingsV1 = Omit<CommunityLedgerV1,'wallet'> & {
 wallet:LedgerWallet | (Omit<Extract<LedgerWallet,{status:'linked'}>,'holdingsStatus'> & {holdingsStatus:'read'|'partial'|'unavailable';holdings:LedgerHoldings})
};
export type LedgerRequest = LedgerQuery & {action:'ledger'};
// Optional approved backend-only PLAYGROUND_DEVNET_MINT; no mint configured by this change.
// Never treat not_read, unavailable, or not_configured as a zero balance.
