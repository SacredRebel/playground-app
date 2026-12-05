import {communityRegistry,onlineCommunities} from '../../data/communities';

// Which world Playground may frame for a community. Only addresses written in this repository:
// a database row can never choose what gets loaded inside Playground.
export function worldFor(id:string):{id:string;name:string;url:string}|null{
 const node=[...communityRegistry,...onlineCommunities].find(n=>n.id===id);
 const url=node?.worldsUrl??(node?.id==='lemuria-worlds'?node.website:undefined);
 return node&&url?{id:node.id,name:node.name,url}:null;
}
