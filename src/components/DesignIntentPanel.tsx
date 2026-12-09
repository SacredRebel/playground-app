import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from './ui/button';
import {prepareDesign,applyDesign,type DesignPreview} from '../lib/playground/design-intent';
import {reviewLayout} from '../lib/playground/community-systems';
import type {Draft,Piece} from '../lib/playground/world-builder';

const description=(p:Piece|undefined)=>p?`${p.kind}: position (${p.x}, ${p.z}), turn ${p.rotation}°, size ${p.scale}x`:'Not present';
export function DesignIntentPanel({draft,selected,revision,onApply}:{draft:Draft;selected:string;revision:number;onApply:(p:DesignPreview)=>void}){
 const [input,setInput]=useState(''),[preview,setPreview]=useState<DesignPreview|null>(null),[notice,setNotice]=useState('');
 const target=draft.pieces.find(p=>p.id===selected);
 const prepare=()=>{const result=prepareDesign(draft,selected,input,'asset-'+crypto.randomUUID(),revision);setPreview(result.ok?result.preview:null);setNotice(result.ok?'Review the proposed change before applying.':result.reason)};
 const apply=()=>{if(!preview)return;const result=applyDesign(draft,preview,revision,true);if(!result.ok){setNotice(result.reason);setPreview(null);return}onApply(result.preview);setPreview(null);setNotice('Applied to the current concept only. Use Undo in the layout editor to reverse it, or save explicitly in My worlds.');};
 const old=preview?.before.pieces.find(p=>p.id===preview.operation.target),next=preview?.after.pieces.find(p=>p.id===preview.operation.target);
 return <section className="space-y-3 rounded-xl border bg-card p-4" aria-labelledby="design-intention-title">
  <h2 id="design-intention-title" className="text-lg font-semibold">Describe a design change</h2>
  <p className="text-sm text-muted-foreground">Local command preview — no AI model or Blender connection. Only the current concept layout can change. Nothing is saved or published automatically.</p>
  <p className="text-sm">Selected object: {target?.kind??'None'}.</p>
  <label className="block text-sm">What would you like to change?<textarea className="mt-1 block w-full rounded border bg-background p-3" rows={2} maxLength={160} value={input} onChange={e=>{setInput(e.target.value);setPreview(null);setNotice('')}} placeholder="Add a garden at 3 5"/></label>
  <div className="flex flex-wrap gap-2">{['Add a garden at 3 5','Move selected to 2 4','Turn selected to 45 degrees','Resize selected to 1.5x'].map(example=><Button type="button" key={example} variant="outline" className="min-h-11 whitespace-normal" onClick={()=>{setInput(example);setPreview(null);setNotice('')}}>{example}</Button>)}</div>
  <Button type="button" className="min-h-11" onClick={prepare} disabled={!input.trim()}>Preview change</Button>
  {preview&&<div className="space-y-2 rounded-lg border p-3">
   <h3 className="font-semibold">Before and after — concept comparison</h3>
   <p className="text-sm">Before: {description(old)}</p><p className="text-sm">After: {description(next)}</p>
   <p className="text-sm">Layout checks after this change (concept rules only):</p>
   <ul className="space-y-1 text-sm">{reviewLayout(preview.after).map(c=><li key={c.id}>{c.pass?'Met':'Review needed'}: {c.label} — {c.detail}</li>)}</ul>
   <div className="flex flex-wrap gap-2"><Button type="button" className="min-h-11" onClick={apply}>Apply to current concept</Button><Button type="button" variant="outline" className="min-h-11" onClick={()=>{setPreview(null);setNotice('Preview discarded. Layout unchanged.')}}>Discard preview</Button></div>
  </div>}
  <p role="status" className="text-sm">{notice}</p>
  <p className="text-sm">For detailed architecture, materials or terrain, <Link className="inline-flex min-h-11 items-center underline" to="/asset-studio">prepare an asset brief</Link>. No real-world approval or construction claim.</p>
 </section>;
}
