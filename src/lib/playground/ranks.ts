export const thresholds=[{rank:'Seed',xp:0},{rank:'Sprout',xp:100},{rank:'Steward',xp:500},{rank:'Builder',xp:1500},{rank:'Guardian',xp:5000},{rank:'Regenerative Pioneer',xp:10000}] as const;
export const cosmetics=['Seed — base avatar','Sprout — golden heart','Steward — turquoise belt','Builder — golden shoulders','Guardian — earth light','Regenerative Pioneer — crown of light'];
export function rankFor(xp:number){if(!Number.isSafeInteger(xp)||xp<0)throw Error('Invalid XP');return [...thresholds].reverse().find(t=>xp>=t.xp)!.rank}
// How far from this rank to the next one, 0..1.
export function rankFraction(xp:number){const next=nextRank(xp);if(!next)return 1;const from=[...thresholds].reverse().find(t=>xp>=t.xp)!.xp;return (xp-from)/(next.xp-from)}
export function nextRank(xp:number){return thresholds.find(t=>t.xp>xp)??null}
