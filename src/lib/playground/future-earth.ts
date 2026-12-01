import world from "../../data/future-earth-world.v1.json";
export const futureWorld=world;
export type Portal=typeof world.portals[number];
export type Era="present"|"future"|"wisdom";
export function visiblePortals(phase:number,era:Era):Portal[]{return era==="present"?[]:world.portals.filter(p=>p.modelPhase<=phase);}
export function discover(visited:string[],id:string,phase:number,era:Era):string[]{return visiblePortals(phase,era).some(p=>p.id===id)&&!visited.includes(id)?[...visited,id]:visited;}
export function schematicPosition(p:Portal){return {left:(7+(p.localPositionMeters[0]+.75)/1.5*86)+"%",top:(9+(p.localPositionMeters[2]+.53125)/1.0625*82)+"%"};}
