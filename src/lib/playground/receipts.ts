import {backend} from './client';
export type Receipt={address:string;network:'devnet'|'localnet';salt:string;commitment:string;issuer:string;memo:string;state:'prepared'|'finalized';signature:string|null;slot:number|null;block_time:string|null};
export type ReceiptItem={instanceId:string;missionId:string;title:string;version:number;xp:number;evidenceDigest:string;verifiedAt:string;receipt:Receipt|null};
export type ReceiptList={enabled:false}|{enabled:true;network:string;issuer:string;address:string|null;items:ReceiptItem[]};
async function call<T>(body:Record<string,unknown>):Promise<T>{
 if(!backend)throw Error('Accounts are not connected here.');
 const r=await backend.functions.invoke('contribution-receipt',{body});
 if(r.error){const detail=await (r.error as {context?:Response}).context?.json?.().catch(()=>null);throw Error(detail?.error||'Receipts are unavailable right now.')}
 return r.data as T;
}
export const listReceipts=()=>call<ReceiptList>({action:'list'});
export const prepareReceipt=(instanceId:string)=>call<{receipt:Receipt}>({action:'prepare',instanceId});
export const confirmReceipt=(instanceId:string,signature?:string)=>call<{receipt:Receipt;pending?:boolean}>({action:'confirm',instanceId,...(signature?{signature}:{})});
// Everything another person needs to check the receipt without Playground. Shared only when the member chooses to.
export function proofOf(item:ReceiptItem){
 const r=item.receipt;if(r?.state!=='finalized')return null;
 return {schema:'playground-receipt:v1',network:r.network,address:r.address,missionId:item.missionId,version:item.version,xp:item.xp,evidenceDigest:item.evidenceDigest,verifiedAt:item.verifiedAt,salt:r.salt,memo:r.memo,signature:r.signature,issuer:r.issuer};
}
