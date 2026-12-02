export type Collider={kind:string;x:number;z:number;r?:number;w?:number;d?:number};
export type Gate={x:number;z:number;to:string};
export type SevenWorld={id:string;title:string;description:string;category:string;model:string;spawn:{x:number;z:number};bound:number;colliders:Collider[];portals:Gate[];triangles:number;tabletopScale:number};
export function canWalk(w:SevenWorld,x:number,z:number){if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>w.bound-.35||Math.abs(z)>w.bound-.35)return false;return !w.colliders.some(c=>c.kind==='circle'?Math.hypot(x-c.x,z-c.z)<(c.r??0)+.35:Math.abs(x-c.x)<(c.w??0)/2+.35&&Math.abs(z-c.z)<(c.d??0)/2+.35)}
export function nearPortal(w:SevenWorld,x:number,z:number){return w.portals.find(p=>Math.hypot(p.x-x,p.z-z)<2.4)}
