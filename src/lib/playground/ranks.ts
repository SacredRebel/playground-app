export const thresholds=[{rank:'Seed',xp:0},{rank:'Sprout',xp:100},{rank:'Steward',xp:500},{rank:'Builder',xp:1500},{rank:'Guardian',xp:5000},{rank:'Regenerative Pioneer',xp:10000}] as const;
export function rankFor(xp:number){if(!Number.isSafeInteger(xp)||xp<0)throw Error('Invalid XP');return [...thresholds].reverse().find(t=>xp>=t.xp)!.rank}
