import {cleanDraft,validateDraft,kinds} from './world-builder';
import type {Draft,Kind,Piece} from './world-builder';

// Local concept operations only. This is not a model, shell, database or Blender executor.
export type DesignOperation =
 | {kind:'move';target:string;x:number;z:number}
 | {kind:'rotate';target:string;rotation:number}
 | {kind:'resize';target:string;scale:number}
 | {kind:'add';target:string;assetKind:Kind;x:number;z:number};
export type DesignPreview={intention:string;operation:DesignOperation;permission:'edit-current-local-concept';baseRevision:string;workspaceRevision:number;before:Draft;after:Draft;expectedResult:'local-concept-only';confirmation:'required';recovery:'discard-or-editor-undo'};
export type PreviewResult={ok:true;preview:DesignPreview}|{ok:false;reason:string};
const fail=(reason:string):PreviewResult=>({ok:false,reason});
const numeric='(-?\\d+(?:\\.\\d+)?)';
const pair=numeric+'(?:\\s*,\\s*|\\s+)'+numeric;
const addPattern=new RegExp('^add (?:a )?(temple|garden|water|home|learning) at '+pair+'$','i');
const movePattern=new RegExp('^move (?:the )?selected(?: object)? to '+pair+'$','i');
const rotatePattern=new RegExp('^(?:turn|rotate) (?:the )?selected(?: object)? to '+numeric+'(?: degrees?)?$','i');
const scalePattern=new RegExp('^(?:resize|scale) (?:the )?selected(?: object)? to '+numeric+'(?:x)?$','i');
const inside=(n:number,min:number,max:number)=>Number.isFinite(n)&&n>=min&&n<=max;
const identity=(d:Draft)=>JSON.stringify(cleanDraft(d));
export function prepareDesign(draft:Draft,selected:string,input:string,newId:string,workspaceRevision:number):PreviewResult{
 if(!validateDraft(draft))return fail('Finish or repair the current layout before requesting a change.');
 if(typeof input!=='string'||input.length>160||!Number.isSafeInteger(workspaceRevision)||workspaceRevision<0)return fail('Use one short design request.');
 const text=input.trim();if(!text||/[\r\n]/.test(input))return fail('Use one short design request.');
 const before=cleanDraft(draft);let op:DesignOperation;let after:Draft;
 const add=text.match(addPattern),move=text.match(movePattern),rotate=text.match(rotatePattern),scale=text.match(scalePattern);
 if(add){
  const assetKind=add[1].toLowerCase() as Kind,x=Number(add[2]),z=Number(add[3]);
  if(!kinds.includes(assetKind)||!inside(x,-15,15)||!inside(z,-15,15))return fail('Choose a position between -15 and 15 on the local layout.');
  if(before.pieces.length>=40||!(/^[a-z0-9-]{1,64}$/).test(newId)||before.pieces.some(p=>p.id===newId))return fail('Object limit reached or new object identifier unavailable.');
  op={kind:'add',target:newId,assetKind,x,z};
  after={...before,pieces:[...before.pieces,{id:newId,kind:assetKind,x,z,rotation:0,scale:1}]};
 }else if(move||rotate||scale){
  const target=before.pieces.find(p=>p.id===selected);
  if(!target)return fail('Select an object in your current layout first.');
  let patch:Partial<Piece>;
  if(move){const x=Number(move[1]),z=Number(move[2]);if(!inside(x,-15,15)||!inside(z,-15,15))return fail('Choose a position between -15 and 15.');op={kind:'move',target:target.id,x,z};patch={x,z};}
  else if(rotate){const rotation=Number(rotate[1]);if(!inside(rotation,-180,180))return fail('Choose a turn between -180 and 180 degrees.');op={kind:'rotate',target:target.id,rotation};patch={rotation};}
  else{const size=Number(scale![1]);if(!inside(size,.5,2))return fail('Choose a size between 0.5x and 2x.');op={kind:'resize',target:target.id,scale:size};patch={scale:size};}
  after={...before,pieces:before.pieces.map(p=>p.id===target.id?{...p,...patch}:p)};
 }else return fail('This local editor supports add, move, turn and resize only. For materials, rooms, furniture, terrain or lighting, prepare a production brief instead.');
 if(!validateDraft(after)||identity(before)===identity(after))return fail('No valid change to preview.');
 return {ok:true,preview:{intention:text,operation:op,permission:'edit-current-local-concept',baseRevision:identity(before),workspaceRevision,before,after:cleanDraft(after),expectedResult:'local-concept-only',confirmation:'required',recovery:'discard-or-editor-undo'}};
}
// Recompute from the current validated draft; never trust an externally supplied after snapshot.
// The caller must pass an explicit local user confirmation. Persistence remains in WorldLibrary.
export function applyDesign(draft:Draft,preview:DesignPreview,workspaceRevision:number,confirmed:boolean):PreviewResult{
 if(!confirmed||!preview||typeof preview!=='object'||!preview.operation||typeof preview.operation.target!=='string'||!validateDraft(draft)||preview.workspaceRevision!==workspaceRevision||identity(draft)!==preview.baseRevision)return fail('The layout changed or confirmation is missing. Prepare a fresh preview.');
 const checked=prepareDesign(draft,preview.operation.target,preview.intention,preview.operation.target,workspaceRevision);
 if(!checked.ok)return checked;
 if(JSON.stringify(checked.preview)!==JSON.stringify(preview))return fail('The preview no longer matches the reviewed change. Prepare it again.');
 return checked;
}
