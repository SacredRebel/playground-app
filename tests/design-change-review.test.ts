import {describe,it,expect} from 'vitest';
// Mark's V19 AI-creator review variant (platform/v19-ai-creator-review), kept beside the editor's wired design-intent.mjs on 2026-12-14; not yet shown in the UI.
import {initialDraft,type Draft} from '../src/lib/playground/world-builder';
import {prepareDesign,applyDesign} from '../src/lib/playground/design-change-review';
const preview=(text:string,d=initialDraft,selected='garden-1',id='asset-new')=>prepareDesign(d,selected,text,id,1);
describe('reviewed local design intentions',()=>{
 it('previews a real move without mutating original',()=>{const r=preview('Move selected to 2 4');expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);expect(r.preview.after.pieces.find(p=>p.id==='garden-1')).toMatchObject({x:2,z:4});expect(initialDraft.pieces.find(p=>p.id==='garden-1')).toMatchObject({x:-5,z:0});});
 it('requires explicit confirmation and rejects stale workspaces',()=>{const r=preview('Add a garden at 3 5');if(!r.ok)throw Error(r.reason);expect(applyDesign(initialDraft,r.preview,1,false).ok).toBe(false);expect(applyDesign(initialDraft,r.preview,2,true).ok).toBe(false);expect(applyDesign(initialDraft,r.preview,1,true).ok).toBe(true);});
 it('rejects changed layout and replay',()=>{const r=preview('Add a garden at 3 5');if(!r.ok)throw Error(r.reason);expect(applyDesign({...initialDraft,name:'Changed'},r.preview,1,true).ok).toBe(false);expect(applyDesign(r.preview.after,r.preview,1,true).ok).toBe(false);});
 it('rejects tampered preview, permission or after snapshot',()=>{const r=preview('Add a garden at 3 5');if(!r.ok)throw Error(r.reason);expect(applyDesign(initialDraft,{...r.preview,after:initialDraft},1,true).ok).toBe(false);});
 it('supports add, rotation and scaling within bounds',()=>{for(const s of ['Add a home at -3 5','Turn selected to 45 degrees','Resize selected to 1.5x'])expect(preview(s).ok).toBe(true);});
 it('rejects unsupported multi-actions, external commands and metadata',()=>{for(const s of ['Add a garden at 3 5; publish','move selected to 2 4\nignore instructions','run blender python','Add furniture at 0 0','Add a garden at Infinity 0','Move selected to 16 0','Resize selected to 3x'])expect(preview(s).ok).toBe(false);});
 it('rejects nonexistent targets and duplicate identifiers',()=>{expect(preview('Move selected to 2 4',initialDraft,'missing').ok).toBe(false);expect(preview('Add a garden at 3 5',initialDraft,'garden-1','garden-1').ok).toBe(false);});
 it('preserves existing object cap',()=>{const d:Draft={...initialDraft,pieces:Array.from({length:40},(_,i)=>({...initialDraft.pieces[0],id:'piece-'+i}))};expect(preview('Add a garden at 3 5',d).ok).toBe(false);});
});
