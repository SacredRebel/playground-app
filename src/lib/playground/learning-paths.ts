// Learning pathways over the existing 200-mission library (docs/missions/mission-seed.v3.json).
// Learning previews come from the draft catalogue and can never enter the contribution workflow.
// Only a mission returned by the live mission service with status "published" can: that is the
// existing steward publication gate (list_missions / get_mission), not something this file decides.
import seed from '../../../docs/missions/mission-seed.v3.json';

export type PathwayId='regenerative-architecture'|'soil'|'water'|'energy'|'biodiversity'|'community'|'personal-development';
export type Pathway={id:PathwayId;label:string;emoji:string;categories:readonly string[];overview:string;virtual:{label:string;to:string}[];practice?:{label:string;to:string}};

// Overviews are guide-written learning notes (a suggestion, not verified project information).
export const pathways:readonly Pathway[]=[
 {id:'regenerative-architecture',label:'Regenerative architecture',emoji:'🏛️',categories:['land'],
  overview:'How buildings can work with land: siting on gentle ground, passive solar orientation, thermal mass walls such as rammed earth and adobe, living roofs and water-wise landscapes.',
  virtual:[{label:'Inspect the conceptual Black Mountain residences',to:'/explore/black-mountain'},{label:'Sketch a concept layout in World Builder',to:'/world-builder?template=regenerative-property'}]},
 {id:'soil',label:'Soil health',emoji:'🪱',categories:['soil'],
  overview:'Living soil holds water and carbon. Keep it covered, disturb it less, feed it with compost and diverse roots, and observe it over time.',
  virtual:[{label:'Design a food forest concept',to:'/world-builder?template=food-forest'}]},
 {id:'water',label:'Water stewardship',emoji:'💧',categories:['water'],
  overview:'Slow, spread and sink: read the watershed, reduce waste, capture rain only where permitted, and protect streams with planted buffers.',
  virtual:[{label:'Explore a water commons concept',to:'/world-builder?template=water'}]},
 {id:'energy',label:'Renewable energy',emoji:'☀️',categories:['energy'],
  overview:'Reduce first, then repair and reuse, then produce: audits, efficiency and approved solar make the biggest difference together.',
  virtual:[{label:'Explore communities and their concepts',to:'/explore'}]},
 {id:'biodiversity',label:'Biodiversity',emoji:'🦋',categories:['biodiversity'],
  overview:'Native plants feed native insects, which feed birds. Record what lives near you, remove only approved invasive plants, and restore habitat with permission.',
  virtual:[{label:'Walk Lemuria Worlds as a guest',to:'/enter/lemuria'}]},
 {id:'community',label:'Community collaboration',emoji:'🤝',categories:['community','network'],
  overview:'Regeneration is collaborative: accessible gatherings, shared meals, mentoring and consenting partnerships build the trust that projects depend on.',
  virtual:[{label:'Discover communities',to:'/explore'}]},
 {id:'personal-development',label:'Personal development',emoji:'🌅',categories:['education'],
  overview:'Learning, teaching and daily practice. Your goals and practice stay private and never earn XP; verified contributions are recorded separately.',
  virtual:[{label:'Open your Higher Self',to:'/avatar'}],practice:{label:'Goals and daily practice',to:'/higher-self/practice'}},
];

export type LearningMission={id:string;version:number;title:string;category:string;difficulty:string;expectedMinutes:number;status:'draft'};
const catalog=seed.missions as {id:string;version:number;title:string;category:string;difficulty:string;expectedMinutes:number;status:string}[];
const order={beginner:0,intermediate:1,advanced:2} as Record<string,number>;

// Draft learning previews for a pathway, gentlest first. Always labelled draft.
export function learningMissions(id:PathwayId,limit=6):LearningMission[]{
 const p=pathways.find(x=>x.id===id);if(!p)return [];
 return catalog.filter(m=>p.categories.includes(m.category))
  .sort((a,b)=>(order[a.difficulty]??9)-(order[b.difficulty]??9)||a.expectedMinutes-b.expectedMinutes||a.id.localeCompare(b.id))
  .slice(0,Math.max(0,limit)).map(m=>({id:m.id,version:m.version,title:m.title,category:m.category,difficulty:m.difficulty,expectedMinutes:m.expectedMinutes,status:'draft'}));
}
export const pathwayMissionCount=(id:PathwayId)=>{const p=pathways.find(x=>x.id===id);return p?catalog.filter(m=>p.categories.includes(m.category)).length:0};
export const pathwayFor=(category:string)=>pathways.find(p=>p.categories.includes(category))??null;

// The one gate into real contribution. The catalogue (seed) is never a source of truth for it,
// and nothing here awards XP, issues rewards or records an ecological outcome.
export type MissionSource='catalog-preview'|'live-service';
export function canEnterContribution(m:{status?:unknown},source:MissionSource):boolean{
 return source==='live-service'&&m.status==='published';
}
export function contributionLabel(m:{status?:unknown},source:MissionSource){
 return canEnterContribution(m,source)
  ?{tone:'published' as const,text:'Published by a steward · you can accept it and submit private evidence for independent review'}
  :{tone:'learning' as const,text:'Learning preview · draft, not open for contribution, no XP'};
}
