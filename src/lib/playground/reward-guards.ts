// Integer base units only. A pure preflight check is NOT a budget reservation or authorization.
export const REAL_MONEY_ENABLED=false;
export const PRODUCTION_REWARDS_ENABLED=false;
export function parseUnits(raw:string){if(!/^(0|[1-9][0-9]*)$/.test(raw))throw Error('Invalid base units');return BigInt(raw)}
export function canReserve(funded:string,reserved:string,settled:string,requested:string){const f=parseUnits(funded),r=parseUnits(reserved),s=parseUnits(settled),a=parseUnits(requested);return a>0n&&r+s<=f&&r+s+a<=f}
export function assertDevnet(network:string){if(network!=='devnet')throw Error('Only devnet is allowed')}
