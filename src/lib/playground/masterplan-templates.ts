// Connects Future Earth regions and the Black Mountain Ranch conceptual masterplan to the World Builder.
// Layouts are derived from the existing source-backed data files, never invented, and stay concept_only.
import bmrWorld from '../../data/future-earth-world.v1.json';
import plan from '../../data/bmr-masterplan.v1.json';
import {cleanDraft,type Draft,type Kind,type Piece} from './world-builder';
import {regions,type Region,isRegion} from './global-world';
import {worldTemplates} from './world-templates';

export type BuilderTemplate={id:string;name:string;description:string;layout:Draft;source:'lemuria'|'bmr-masterplan'|'future-earth';disclaimer?:string};

/** Masterplan zone → closest World Builder kit piece. */
export const zoneKind:Record<string,Kind>={residences:'home',wellness:'temple',agriculture:'garden',habitat:'garden',infrastructure:'water',media:'learning',partners:'learning',culture:'learning'};
/** Presentation metres in the BMR concept model are ~1:20 of the builder grid. Not geographic. */
const BMR_GRID=20;
const round=(v:number)=>Math.round(v*10)/10;
const clampGrid=(v:number)=>Math.max(-14,Math.min(14,v));

export const bmrPhases=plan.phases.map(p=>({number:p.number,title:p.title}));
export function bmrPhaseTemplate(phase:number):BuilderTemplate|null{
 const ph=plan.phases.find(p=>p.number===phase);if(!ph)return null;
 const pieces:Piece[]=bmrWorld.portals.filter(p=>p.modelPhase<=phase&&zoneKind[p.id]).map(p=>({id:'bmr-'+p.id,kind:zoneKind[p.id],x:clampGrid(round(p.localPositionMeters[0]*BMR_GRID)),z:clampGrid(round(p.localPositionMeters[2]*BMR_GRID)),rotation:0,scale:p.modelPhase===phase?1.2:1}));
 const name=('Black Mountain masterplan · Phase '+ph.number+' '+ph.title).slice(0,80);
 return{id:'bmr-phase-'+ph.number,name,description:'Zones from the conceptual masterplan up to phase '+ph.number+'. Arrangement follows the concept model, not survey data.',layout:cleanDraft({version:1,name,status:'concept_only',pieces}),source:'bmr-masterplan',disclaimer:plan.disclaimer};
}

const themeKind:Record<string,Kind>={soil:'garden',water:'water',biodiversity:'garden',energy:'home',community:'temple',education:'learning',technology:'learning'};
const themeSpots:Record<string,[number,number]>={soil:[-8,-6],water:[8,-6],biodiversity:[-8,0],energy:[8,0],community:[-8,6],education:[8,6],technology:[0,-9]};
export function futureEarthTemplate(region:string):BuilderTemplate|null{
 if(!isRegion(region))return null;const r=regions.find(x=>x.id===region)!;
 const themes=region==='antarctica'?['education','technology']:Object.keys(themeKind);
 const pieces:Piece[]=themes.map(t=>({id:'fe-'+t,kind:themeKind[t],x:themeSpots[t][0],z:themeSpots[t][1],rotation:0,scale:1.2}));
 const name=('Future Earth · '+r.label+' concept').slice(0,80);
 return{id:'future-earth-'+region,name,description:r.theme+'. One kit piece per regional theme; not a claim about any real place or community.',layout:cleanDraft({version:1,name,status:'concept_only',pieces}),source:'future-earth',disclaimer:region==='antarctica'?'Virtual learning only; no physical development.':undefined};
}

export const linkedTemplates:BuilderTemplate[]=[...bmrPhases.map(p=>bmrPhaseTemplate(p.number)!),...regions.map(r=>futureEarthTemplate(r.id as Region)!)];
/** One lookup for every template id the World Builder accepts via ?template=. */
export function resolveTemplate(id:string|null):BuilderTemplate|null{
 if(!id)return null;const base=worldTemplates.find(t=>t.id===id);if(base)return{id:base.id,name:base.name,description:base.description,layout:base.layout,source:'lemuria'};
 const bmr=/^bmr-phase-(\d)$/.exec(id);if(bmr)return bmrPhaseTemplate(Number(bmr[1]));
 const fe=/^future-earth-([a-z-]+)$/.exec(id);if(fe)return futureEarthTemplate(fe[1]);
 return null;
}
export const builderLink=(id:string,walk=false)=>'/world-builder?template='+encodeURIComponent(id)+(walk?'&mode=walk':'');
