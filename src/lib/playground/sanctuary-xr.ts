import {canWalk,type Point,type SanctuaryManifest} from './sanctuary';
export const TABLETOP_SCALE=1/65;
export function horizontalSurface(matrix:ArrayLike<number>){return matrix.length===16&&Array.from(matrix).every(Number.isFinite)&&matrix[5]>=.85&&matrix[5]<=1.001}
export function teleportDestination(m:SanctuaryManifest,origin:{x:number;y:number;z:number},direction:{x:number;y:number;z:number},offset:Point):Point|null{
 if(![origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,offset.x,offset.z].every(Number.isFinite))return null;
 const norm=Math.hypot(direction.x,direction.y,direction.z);
 if(norm<.001||direction.y/norm>=-.08||origin.y<=0)return null;
 const distance=-origin.y/direction.y;
 if(distance*norm>12)return null;
 const p={x:origin.x+direction.x*distance-offset.x,z:origin.z+direction.z*distance-offset.z};
 return canWalk(m,p)?p:null;
}
export function teleportOffset(target:Point,head:Point):Point{return{x:head.x-target.x,z:head.z-target.z}}
