import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from './ui/button';
import {CONTROL} from './kit/Field';
import {createDesignIntentEngine,type DesignResponse,type DesignPreview} from '../lib/playground/design-intent.mjs';
import {cleanDraft,validateDraft,assetPrompt,stages,type Draft,type Piece} from '../lib/playground/world-builder';
import {reviewLayout} from '../lib/playground/community-systems';
type Engine=ReturnType<typeof createDesignIntentEngine>;
const describe=(p:Piece|null)=>p?p.kind+' · ('+p.x+', '+p.z+') m · '+p.rotation+'° · '+p.scale+'×':'Not present';
function LayoutComparison({draft,target,label}:{draft:Draft;target:string;label:string}){
 return <figure className="space-y-1"><figcaption className="text-sm font-medium">{label}</figcaption><svg role="img" aria-label={label+' conceptual layout'} viewBox="-17 -17 34 34" className="w-full max-h-44 rounded border bg-emerald-950"><path d="M-15 0H15M0 -15V15" stroke="#a7f3d0" strokeWidth=".1" opacity=".5"/>{draft.pieces.map(p=><g key={p.id} transform={'translate('+p.x+' '+p.z+') rotate('+p.rotation+')'}><rect x={-1.5*p.scale} y={-1.5*p.scale} width={3*p.scale} height={3*p.scale} rx=".25" fill={p.id===target?'#facc15':'#6ee7b7'} stroke="#fff" strokeWidth=".12"/></g>)}</svg></figure>
}
export function DesignIntentPanel({draft,selected,revision,onApply,onWalk,onClosePreview}:{draft:Draft;selected:string;revision:number;onApply:(engine:Engine,proposal:DesignPreview)=>void;onWalk:(draft:Draft)=>void;onClosePreview:()=>void}){
 const [engine]=useState(()=>createDesignIntentEngine(validateDraft,cleanDraft));
 const [input,setInput]=useState(''),[response,setResponse]=useState<DesignResponse|null>(null),[brief,setBrief]=useState<{text:string;revision:number;selected:string}|null>(null);
 const [context,setContext]=useState<{revision:number;selected:string}|null>(null);
 const stale=context!==null&&(context.revision!==revision||context.selected!==selected);
 const comparison=response?.kind==='preview'&&!stale?engine.inspect(response,draft,selected,revision):null;
 const piece=draft.pieces.find(p=>p.id===selected);
 function discard(){if(response?.kind==='preview')engine.discard(response);setResponse(null);setContext(null);onClosePreview()}
 function preview(request:string){discard();setBrief(null);setResponse(engine.preview(request,draft,selected,revision));setContext({revision,selected})}
 function edit(value:string){discard();setBrief(null);setInput(value)}
 return <section className="rounded-3xl border bg-card p-5 space-y-3" aria-labelledby="design-intent-title">
 <h2 id="design-intent-title" className="text-lg font-semibold">Ask &amp; design</h2>
 <p className="text-sm text-muted-foreground">Local design assistant · no AI provider or Blender connection. Nothing leaves this editor.</p>
 <p className="text-sm">Current concept: {draft.name} · {draft.pieces.length} objects. Selected: {describe(piece??null)}.</p>
 <form className="space-y-2" onSubmit={e=>{e.preventDefault();preview(input)}}>
 <label className="block text-sm">Design request<textarea maxLength={180} className={CONTROL} rows={2} value={input} onChange={e=>edit(e.target.value)}/></label>
 <div className="flex flex-wrap gap-2"><Button type="submit" variant="outline" disabled={!input.trim()}>Preview request</Button><Button type="button" variant="outline" onClick={()=>{setInput('what am I looking at?');preview('what am I looking at?')}}>Describe selection</Button><Button type="button" variant="outline" disabled={!input.trim()||!validateDraft(draft)} onClick={()=>{discard();setBrief({text:input.trim(),revision,selected})}}>Prepare review brief</Button></div>
 </form>
 <p className="text-xs text-muted-foreground">Try: add a garden at 10, 10 · move selected to 8, 8 · rotate selected to 45 degrees · resize selected to 1.2x · prepare project plan.</p>
 {response&&<div className="rounded-2xl border p-3 space-y-2"><p role="status">{stale?'Context changed. Preview the request again.':response.message}</p>
 {response.kind==='preview'&&comparison&&<><h3 className="font-medium">Compare before and after</h3><div className="grid grid-cols-2 gap-2"><LayoutComparison draft={draft} target={response.operation.id} label="Before"/><LayoutComparison draft={comparison.layout} target={response.operation.id} label="Proposed"/></div><p className="text-sm">Before: {describe(comparison.before)}. Proposed: {describe(comparison.after)}.</p><p className="text-xs">Revision {response.revision} · local concept change only; original assets and saved account copy are unchanged.</p><h4 className="font-medium text-sm">Concept review</h4><ul className="text-xs space-y-1">{reviewLayout(comparison.layout).filter(c=>!c.pass).map(c=><li key={c.id}>{c.label}: {c.detail}</li>)}</ul><p className="text-xs text-muted-foreground">Approximate layout checks, not site engineering or ecological findings.</p><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={()=>onWalk(comparison.layout)}>Walk proposed layout</Button><Button type="button" variant="outline" onClick={()=>{onApply(engine,response);setResponse(null);setContext(null)}}>Apply to draft</Button></div></>}
 <Button type="button" variant="outline" onClick={discard}>Discard preview</Button></div>}
 {brief&&<div className="rounded-2xl border p-3 space-y-2 text-sm"><h3 className="font-medium">Concept review brief</h3>{brief.revision!==revision||brief.selected!==selected?<p role="status">Context changed. Prepare the brief again.</p>:<><p className="break-words">{brief.text}</p><p>Unreviewed request only. No geometry, project record or approval created.</p><h4 className="font-medium">Planning milestones</h4><ol className="list-decimal pl-5">{stages.slice(0,6).map(step=><li key={step}>{step}</li>)}</ol><h4 className="font-medium">Asset requirements</h4><p>{piece?assetPrompt(piece.kind):'Identify approved assets in Asset Studio. Keep editable originals, licensing, scale, collision and performance evidence.'}</p><h4 className="font-medium">Review questions</h4><ul className="list-disc pl-5"><li>Which dimensions, materials and lighting are assumptions?</li><li>What site, accessibility, safety and ecological reviews are required?</li><li>Which owner approvals and asset revisions are missing?</li><li>Which alternatives should be compared?</li></ul><div className="flex flex-wrap gap-3"><Link className="underline inline-flex min-h-11 items-center" to="/asset-studio">Asset Studio</Link><Link className="underline inline-flex min-h-11 items-center" to="/projects">Project workspace</Link></div><p className="text-xs">Review manually using existing authorized tools. No automatic project creation, collaboration or publication.</p></>}</div>}
 </section>;
}
