import {cleanDraft,validateDraft,type Draft,type Piece} from './world-builder';
export type SavedWorld={id:string;layout:Draft};
export function validWorldId(id:string){return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)}
export function libraryKey(uid:string){return 'playground-world-library-v1:'+uid}
export function readLibrary(uid:string):SavedWorld[]{try{const v:unknown=JSON.parse(localStorage.getItem(libraryKey(uid))??localStorage.getItem('lemuria-world-library-v1:'+uid)??'[]');return Array.isArray(v)?v.slice(0,20).filter(x=>x&&typeof x.id==='string'&&validWorldId(x.id)&&validateDraft(x.layout)).map(x=>({id:x.id,layout:cleanDraft(x.layout)})):[]}catch{return []}}
export function saveLocalWorld(uid:string,id:string,layout:Draft){if(!validWorldId(id))throw Error('Invalid ID');const rows=readLibrary(uid).filter(r=>r.id!==id);if(rows.length>=20)throw Error('Library full');const next=[{id,layout:cleanDraft(layout)},...rows];localStorage.setItem(libraryKey(uid),JSON.stringify(next));return next}
export function removeLocalWorld(uid:string,id:string){const next=readLibrary(uid).filter(r=>r.id!==id);localStorage.setItem(libraryKey(uid),JSON.stringify(next));return next}
export type WalkPosition={x:number;z:number};
function blocked(n:WalkPosition,pieces:Piece[]){return pieces.some(p=>Math.hypot(n.x-p.x,n.z-p.z)<2.13*p.scale+.25)}
export function stepWorld(pos:WalkPosition,dx:number,dz:number,pieces:Piece[]):WalkPosition{const n={x:Math.max(-16,Math.min(16,pos.x+dx)),z:Math.max(-16,Math.min(16,pos.z+dz))};return blocked(n,pieces)?pos:n}
export function spawnWorld(pieces:Piece[]):WalkPosition{for(let z=16;z>=-16;z--)for(let x=-16;x<=16;x++)if(!blocked({x,z},pieces))return{x,z};return{x:0,z:0}}
