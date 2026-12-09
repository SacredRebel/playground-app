import {useState} from 'react';
import {Button} from './ui/button';
import {createDesignIntentEngine,type DesignResponse,type DesignPreview} from '../lib/playground/design-intent.mjs';
import {cleanDraft,validateDraft,type Draft} from '../lib/playground/world-builder';
type Engine=ReturnType<typeof createDesignIntentEngine>;
export function DesignIntentPanel({draft,selected,revision,onApply}:{draft:Draft;selected:string;revision:number;onApply:(engine:Engine,proposal:DesignPreview)=>void}){
 const [engine]=useState(()=>createDesignIntentEngine(validateDraft,cleanDraft));
 const [input,setInput]=useState('');
 const [response,setResponse]=useState<DesignResponse|null>(null);
 const [context,setContext]=useState<{revision:number;selected:string}|null>(null);
 const stale=context!==null&&(context.revision!==revision||context.selected!==selected);
 function preview(){setResponse(engine.preview(input,draft,selected,revision));setContext({revision,selected})}
 return <section className="rounded-xl border bg-card p-4 space-y-3" aria-labelledby="design-intent-title">
 <h2 id="design-intent-title" className="text-lg font-semibold">Ask &amp; design</h2>
 <p className="text-sm text-muted-foreground">Local design assistant · no AI provider or Blender connection. Describe a simple change in words. Nothing leaves this editor.</p>
 <form className="space-y-2" onSubmit={e=>{e.preventDefault();preview()}}>
 <label className="block text-sm">Design request<textarea maxLength={180} className="block w-full rounded border bg-background p-2" rows={2} value={input} onChange={e=>{setInput(e.target.value);setResponse(null);setContext(null)}}/></label>
 <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!input.trim()}>Preview request</Button><Button type="button" variant="outline" onClick={()=>{setInput('what am I looking at?');setResponse(engine.preview('what am I looking at?',draft,selected,revision));setContext({revision,selected})}}>Describe selection</Button></div>
 </form>
 <p className="text-xs text-muted-foreground">Try: add a garden at 10, 10 · move selected to 8, 8 · rotate selected to 45 degrees · resize selected to 1.2x · prepare project plan.</p>
 {response&&<div className="rounded-lg border p-3 space-y-2"><p role="status">{stale?'Context changed. Preview the request again.':response.message}</p>{response.kind==='preview'&&!stale&&<><p className="text-sm">Concept change only. Applying updates the open layout, not your saved account copy or original asset.</p><Button onClick={()=>{onApply(engine,response);setResponse(null);setContext(null)}}>Apply to draft</Button></>}<Button variant="outline" onClick={()=>{setResponse(null);setContext(null)}}>Discard preview</Button></div>}
 </section>;
}
