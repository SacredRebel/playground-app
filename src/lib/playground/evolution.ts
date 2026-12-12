import type {Progress} from '../../../docs/missions/adapter-contract.v1';
import {rankFor} from './ranks';

export type VerifiedProgress=Progress&{skills:Record<string,number>;streak:number;distinctDays:number};
const count=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);

// The server's existing get_progress result is the only source for verified XP.
// Reject malformed results instead of converting missing values to achievements.
export function parseVerifiedProgress(raw:unknown):VerifiedProgress|null{
 if(!record(raw))return null;
 const {verifiedXp,rank,badges,skills,streak,distinctDays,completedCount,activeCount}=raw;
 if(!count(verifiedXp)||!count(streak)||!count(distinctDays)||!count(completedCount)||!count(activeCount)||typeof rank!=='string'||rank!==rankFor(verifiedXp)||streak>distinctDays||distinctDays>completedCount)return null;
 if(!Array.isArray(badges)||!badges.every((b):b is string=>typeof b==='string'&&b.trim().length>0)||new Set(badges).size!==badges.length||!record(skills))return null;
 const entries=Object.entries(skills);
 if(entries.some(([k,v])=>!/^[a-z][a-z0-9_-]{0,63}$/.test(k)||!count(v)||v>completedCount))return null;
 return {verifiedXp,rank,badges:[...badges],skills:Object.fromEntries(entries) as Record<string,number>,streak,distinctDays,completedCount,activeCount};
}

export const evolutionPaths=[
 {id:'learning',label:'Learning',emoji:'📚',description:'Explore lessons and published learning missions.',to:'/missions',action:'Find learning missions',categories:['education']},
 {id:'creativity',label:'Creativity',emoji:'🎨',description:'Create worlds, projects and media; verified missions are recorded separately.',to:'/world-builder',action:'Open world builder',categories:['media','technology']},
 {id:'regeneration',label:'Regeneration',emoji:'🌱',description:'Discover published missions and their evidence requirements.',to:'/missions',action:'Explore missions',categories:['soil','water','biodiversity','energy','land']},
 {id:'community',label:'Community',emoji:'🤝',description:'Join optional teams and published challenges.',to:'/challenges',action:'Explore challenges',categories:['community','network']},
 {id:'personal',label:'Personal practice',emoji:'✨',description:'Private, self-reported goals and check-ins; no XP or public ranking.',to:'/higher-self/practice',action:'Open private practice',categories:[]},
 {id:'exploration',label:'Exploration',emoji:'🌍',description:'Visit community worlds. Gameplay achievements stay with the world.',to:'/worlds',action:'Explore worlds',categories:[]}
] as const;

// Category counts are distinct mission IDs per category, not a sum of verified instances.
export function pathSkills(path:typeof evolutionPaths[number],data:VerifiedProgress|null){
 return data?path.categories.map(category=>({category,count:data.skills[category]??0})):[];
}
