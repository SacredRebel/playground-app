import manifest from '../../data/component-kit.v1.json';
import type {Kind,Piece} from './world-builder';
export const approvedComponents=manifest.assets;
export function approvedComponent(id:unknown){return typeof id==='string'?approvedComponents.find(a=>a.id===id):undefined}
export function validComponent(id:unknown,kind:Kind){return id===undefined||approvedComponent(id)?.kind===kind}
export function componentFootprint(p:Piece){const a=approvedComponent(p.componentId);return a?{width:a.collision.width,depth:a.collision.depth,walkable:a.id==='ll-component-path'}:undefined}
