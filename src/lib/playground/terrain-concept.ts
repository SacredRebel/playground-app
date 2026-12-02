import plan from '../../data/future-earth-world.v1.json';
import type {TerrainGrid} from './terrain-grid';
export type ConceptPoint={id:string;easting:number;northing:number};
export type ConceptOverlay={schema:'lemuria-bmr-concept-points/v1';source:string;horizontalCRS:string;verticalDatum:string;points:ConceptPoint[]};
export function projectedToLocal(g:TerrainGrid,easting:number,northing:number){return{x:easting-g.origin.easting,z:g.origin.northing-northing}}
export function sampleTerrain(g:TerrainGrid,x:number,z:number):number|null{
 const c=x/g.step,r=-z/g.step;if(!Number.isFinite(c)||!Number.isFinite(r)||c<0||r<0||c>g.cols-1||r>g.rows-1)return null;
 const i=Math.min(g.cols-2,Math.floor(c)),j=Math.min(g.rows-2,Math.floor(r)),u=c-i,v=r-j;
 const a=g.heights[j*g.cols+i],b=g.heights[j*g.cols+i+1],d=g.heights[(j+1)*g.cols+i],e=g.heights[(j+1)*g.cols+i+1];
 // Same diagonal as gridMesh, piecewise-linear interpolation.
 return u+v<=1?a+(b-a)*u+(d-a)*v:e+(d-e)*(1-u)+(b-e)*(1-v);
}
export function conceptOverlay(v:unknown,g:TerrainGrid):ConceptOverlay{
 if(!v||typeof v!=='object')throw Error('Invalid concept points');const o=v as ConceptOverlay;
 if(o.schema!=='lemuria-bmr-concept-points/v1'||typeof o.source!=='string'||!o.source.trim()||o.source.length>300||o.horizontalCRS!==g.horizontalCRS||o.verticalDatum!==g.verticalDatum||!Array.isArray(o.points)||!o.points.length||o.points.length>8)throw Error('Concept points require matching terrain CRS and datum, provenance and 1–8 approved program IDs');
 const seen=new Set<string>();for(const p of o.points){if(!p||!plan.portals.some(a=>a.id===p.id)||seen.has(p.id)||!Number.isFinite(p.easting)||!Number.isFinite(p.northing))throw Error('Unknown or duplicate program ID or invalid coordinates');const l=projectedToLocal(g,p.easting,p.northing);if(sampleTerrain(g,l.x,l.z)===null)throw Error('Concept point outside imported terrain');seen.add(p.id)}
 return {schema:o.schema,source:o.source.trim(),horizontalCRS:o.horizontalCRS,verticalDatum:o.verticalDatum,points:o.points.map(({id,easting,northing})=>({id,easting,northing}))}
}
export function conceptMarkers(g:TerrainGrid,o:ConceptOverlay,phase:number){const base=Math.min(...g.heights);return o.points.flatMap(p=>{const program=plan.portals.find(a=>a.id===p.id);const l=projectedToLocal(g,p.easting,p.northing),h=sampleTerrain(g,l.x,l.z);return program&&program.modelPhase<=phase&&h!==null?[{id:p.id,title:program.title,phase:program.modelPhase,missionIds:program.missionIds,x:l.x,y:h-base,z:l.z}]:[]})}
