// The character card a host hands a community world: how the person looks, never who they are.
// Every field is rebuilt from an allow-list, so a name, email or file name cannot travel with it.
import {isBody,type Body} from './character-store';
import {naturalColors,type CharacterLook} from './types';

export type CharacterCard={v:1;body:Body|null;colors:{skin:string;hair:string;outfit:string;eyes:string|null};outfit:string|null;items:string[]};
const colour=(value:unknown)=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():null;
const id=(value:unknown)=>typeof value==='string'&&/^[a-z0-9-]{1,64}$/.test(value)?value:null;

export function characterCard(input:{body:unknown;look:CharacterLook;outfitId?:string;itemIds?:readonly string[]}):CharacterCard{
 const {body,look,outfitId,itemIds=[]}=input;
 return {v:1,body:isBody(body)?body:null,
  colors:{skin:colour(look.skin)??naturalColors.skin,hair:colour(look.hair)??naturalColors.hair,outfit:colour(look.outfit)??naturalColors.outfit,eyes:colour(look.style?.eyeColor)},
  outfit:id(outfitId),items:itemIds.map(id).filter((v):v is string=>v!==null).slice(0,32)};
}
// base64url of the JSON; every value above is ASCII, so btoa is enough.
export const encodeCard=(card:CharacterCard)=>btoa(JSON.stringify(card)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
// A world reads the card from the URL fragment, which is never sent to a server.
export const withCard=(url:string,card:CharacterCard)=>url.replace(/#.*$/,'').replace(/\/?$/,'/')+'#character='+encodeCard(card);
