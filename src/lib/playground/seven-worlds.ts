export type Collider={kind:string;x:number;z:number;r?:number;w?:number;d?:number};
export type Gate={x:number;z:number;to:string};
export type SevenWorld={id:string;title:string;description:string;category:string;model:string;spawn:{x:number;z:number};bound:number;colliders:Collider[];portals:Gate[];triangles:number;tabletopScale:number};
export function canWalk(w:SevenWorld,x:number,z:number){if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>w.bound-.35||Math.abs(z)>w.bound-.35)return false;return !w.colliders.some(c=>c.kind==='circle'?Math.hypot(x-c.x,z-c.z)<(c.r??0)+.35:Math.abs(x-c.x)<(c.w??0)/2+.35&&Math.abs(z-c.z)<(c.d??0)/2+.35)}
export function nearPortal(w:SevenWorld,x:number,z:number){return w.portals.find(p=>Math.hypot(p.x-x,p.z-z)<2.4)}

import type {SanctuaryManifest,Point} from './sanctuary';
export function xrWorld(w:SevenWorld,all:SevenWorld[]):SanctuaryManifest{
 const colliders:SanctuaryManifest['colliders']=w.colliders.map(c=>{
  if(c.kind==='circle'&&Number.isFinite(c.r)&&c.r!>0)return {kind:'circle',x:c.x,z:c.z,r:c.r!};
  if(c.kind==='box'&&Number.isFinite(c.w)&&Number.isFinite(c.d)&&c.w!>0&&c.d!>0)return {kind:'box',x:c.x,z:c.z,w:c.w!,d:c.d!};
  throw Error('Invalid world collision');
 });
 return {schema:'lemuria-seven-worlds/xr-v1',id:w.id,provenance:'procedural_concept',spawn:w.spawn,bounds:{minX:-w.bound,maxX:w.bound,minZ:-w.bound,maxZ:w.bound},colliders,portals:w.portals.map((g,i)=>({id:'gate-'+i,x:g.x,z:g.z,title:all.find(a=>a.id===g.to)?.title??g.to,category:w.category})),gathering:[],lighting:{hemisphere:{sky:'#fff2dc',ground:'#53684a',intensity:2},sun:{position:[20,35,10],intensity:2.1}}}
}
// Only for isolated, same-browser preview; never send these coordinates to the authorized central room.
export function toPreview(w:SevenWorld,p:Point):Point{return{x:p.x/w.bound*7,z:p.z/w.bound*7}}
export function fromPreview(w:SevenWorld,p:Point):Point{return{x:p.x/7*w.bound,z:p.z/7*w.bound}}
export function worldActivityId(id:string){return ({'living-gardens':'garden','water-sanctuary':'water','house-of-wisdom':'wisdom','community-circle':'community'} as Record<string,string>)[id]}
