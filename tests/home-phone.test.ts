import {describe,it,expect} from 'vitest';
import {characterCard,encodeCard,withCard} from '../src/character/card';
import {stickVector} from '../src/components/home/Joystick';
import {worldFor,WORLD_INPUT_PROTOCOL,acceptsWorldInputAck,type WorldInputRequest} from '../src/lib/playground/worlds';

const decode=(text:string)=>JSON.parse(Buffer.from(text,'base64url').toString());
describe('character card',()=>{
 it('carries the look and nothing personal',()=>{
  const look={name:'Paul',email:'a@b.c',skin:'#B57A55',hair:'#33251d',outfit:'javascript:1',style:{eyeColor:'#224466'}};
  const card=characterCard({body:'aarav',look:look as never,outfitId:'../x',itemIds:['seed-crown','Bad Id']});
  expect(card).toEqual({v:1,body:'aarav',colors:{skin:'#b57a55',hair:'#33251d',outfit:'#176b5b',eyes:'#224466'},outfit:null,items:['seed-crown']});
  expect(decode(encodeCard(card))).toEqual(card);
  expect(characterCard({body:'my-face.glb',look}).body).toBeNull();
 });
 it('travels in the fragment, in base64url',()=>{
  const url=withCard('https://lemuria-worlds.vercel.app',characterCard({body:null,look:{skin:'#000000',hair:'#ffffff',outfit:'#123456'}}));
  expect(url).toMatch(/^https:\/\/lemuria-worlds\.vercel\.app\/#character=[A-Za-z0-9_-]+$/);
 });
});
describe('worlds frame',()=>{
 it('only frames addresses written in the repository',()=>{
  expect(worldFor('lemuria')?.url).toBe('https://lemuria-worlds.vercel.app/portal');
  expect(worldFor('lemuria-worlds')?.url).toBe('https://lemuria-worlds.vercel.app/portal');
  for(const id of ['decentraland','howard','nope',''])expect(worldFor(id)).toBeNull();
 });
});
describe('joystick',()=>{
 it('never walks faster than a key and rests in the middle',()=>{
  expect(stickVector(1,1,56)).toEqual([0,0]);
  expect(Math.hypot(...stickVector(500,500,56))).toBeCloseTo(1);
  expect(stickVector(0,-28,56)).toEqual([0,-.5]);
 });
});

describe('world phone input acknowledgement',()=>{
 const origin='https://lemuria-worlds.vercel.app';
 const frame={} as Window;
 const request:WorldInputRequest={protocol:WORLD_INPUT_PROTOCOL,kind:'set',session:'visit-1',seq:2,paused:true};
 const ack={...request,kind:'ack'};
 const accepts=(data:unknown,from=origin,source:Window|null=frame)=>acceptsWorldInputAck({data,origin:from,source},origin,frame,request);
 it('accepts only the current matching pause response',()=>{
  expect(accepts(ack)).toBe(true);
  for(const data of [{...ack,kind:'set'},{...ack,protocol:'unknown'},{...ack,session:'old'},{...ack,seq:1},{...ack,paused:false},{...ack,token:'unexpected'},null,[]])expect(accepts(data)).toBe(false);
 });
 it('rejects messages from another origin or frame',()=>{
  expect(accepts(ack,'https://other.example')).toBe(false);
  expect(accepts(ack,origin,{} as Window)).toBe(false);
  expect(accepts(ack,origin,null)).toBe(false);
  expect(acceptsWorldInputAck({data:ack,origin,source:null},origin,null,request)).toBe(false);
 });
 it('cannot apply a pause acknowledgement to a later resume',()=>{
  const resume={...request,seq:3,paused:false};
  expect(acceptsWorldInputAck({data:ack,origin,source:frame},origin,frame,resume)).toBe(false);
  expect(acceptsWorldInputAck({data:{...resume,kind:'ack'},origin,source:frame},origin,frame,resume)).toBe(true);
 });
});
