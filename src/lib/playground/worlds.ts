import {LEMURIA_WORLDS_URL} from '../../data/communities';

// Which world Playground may frame for a community. Only addresses written in this repository:
// a database row can never choose what gets loaded inside Playground.
export function worldFor(id:string):{id:string;name:string;url:string}|null{
 if(id!=='lemuria'&&id!=='lemuria-worlds')return null;
 return {id:'lemuria',name:'Lemuria',url:LEMURIA_WORLDS_URL.replace(/\/$/,'')+'/portal'};
}
