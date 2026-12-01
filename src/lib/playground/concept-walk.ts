import type {Portal} from './future-earth';import type {Position} from './higher-self';
// Scale the local concept coordinates into a navigable practice scene; not GIS or actual dimensions.
export function portalPosition(p:Portal):Position{return {x:p.localPositionMeters[0]*10,z:p.localPositionMeters[2]*10}}
export function walk(p:Position,dx:number,dz:number):Position{if(!Number.isFinite(dx)||!Number.isFinite(dz))return p;return {x:Math.max(-8,Math.min(8,p.x+Math.max(-1,Math.min(1,dx)))),z:Math.max(-6,Math.min(6,p.z+Math.max(-1,Math.min(1,dz))))}}
export function nearPortal(p:Position,portals:Portal[]):Portal|undefined{return [...portals].sort((a,b)=>distance(p,a)-distance(p,b)).find(a=>distance(p,a)<=1)}
function distance(p:Position,a:Portal){const q=portalPosition(a);return Math.hypot(p.x-q.x,p.z-q.z)}
