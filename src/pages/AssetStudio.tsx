import {Fragment,useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../components/ui/button';
import {PageIntro} from '../components/kit/Page';
import {Note} from '../components/kit/Chip';
import {Card,Fold} from '../components/kit/Section';
import {InPlace} from '../components/kit/InPlace';
import {CONTROL} from '../components/kit/Field';
import {productionBriefs,productionPrompt,assetAcceptance,type BriefId} from '../lib/playground/asset-production';

const PLAIN:Record<BriefId,string>={
 avatar:'A realistic adult character that can move and show expressions.',
 temple:'An open round colonnade with steps and a shallow water basin.',
 garden:'Raised beds with plants and simple paths.',
 world:'One small gathering scene put together from approved parts.',
};

export default function AssetStudio(){
 const [id,setId]=useState<BriefId|null>(null),[notice,setNotice]=useState(''),[checked,setChecked]=useState<string[]>([]);
 const open=(next:BriefId)=>{setId(next);setChecked([]);setNotice('')};
 return <main className="min-h-screen bg-background"><div className="space-y-5 px-4 pb-5 pt-2 sm:px-6 sm:pt-3 lg:px-8">
  <PageIntro emoji="🎨" eyebrow="Playground · production studio" title="Asset briefs" purpose="Prepare production-ready briefs, then review real editable assets before integrating them into the game." note={<Note kind="concept" label="Prompts only">No generator is called and no face photo is uploaded. These are prompts and acceptance criteria, not generated assets.</Note>}/>
  <h2 className="text-lg font-semibold">Human &amp; world asset studio</h2>
  <div className="grid grid-flow-row-dense gap-3 sm:grid-cols-2">{productionBriefs.map(b=>{
   const isOpen=b.id===id;
   return <Fragment key={b.id}>
    <button type="button" aria-expanded={isOpen} className={'min-h-11 rounded-3xl border bg-card p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] '+(isOpen?'border-primary':'')} onClick={e=>{e.currentTarget.focus();if(isOpen)setId(null);else open(b.id)}}>
     <strong className="block">{b.title}</strong><span className="mt-1 block text-sm text-muted-foreground">{PLAIN[b.id]}</span>
    </button>
    {isOpen&&<InPlace key={b.id} label={b.title} closeLabel="Close brief" onClose={()=>setId(null)} className="relative col-span-full min-w-0 scroll-mt-24 space-y-3 rounded-3xl border border-primary bg-card p-5">
      <h2 className="pr-12 text-lg font-semibold">{b.title}</h2>
      <Button onClick={()=>void navigator.clipboard.writeText(productionPrompt(b.id)).then(()=>setNotice('Prompt copied.')).catch(()=>setNotice('Select the text to copy manually.'))}>Copy production prompt</Button>
      <p role="status" className="text-sm">{notice}</p>
      <textarea readOnly aria-label="Asset production prompt" className={CONTROL+' min-h-80 max-w-3xl leading-relaxed'} value={productionPrompt(b.id)}/>
      <Fold title="Technical targets" summary="How large and detailed the files may be, for the person building them.">
       <p className="max-w-3xl text-sm">{b.budget}</p>
       <p className="max-w-3xl text-sm text-muted-foreground">Triangles measure detail. LOD0 is the close-up version and LOD1 the far-away one. GLB is the 3D file. Draw calls and fps measure how smoothly a phone shows it.</p>
      </Fold>
     </InPlace>}
   </Fragment>})}</div>
  {!id&&<Button onClick={()=>open('avatar')}>Start with the human brief</Button>}
  <Card className="space-y-1">
   <h2 className="text-lg font-semibold">Asset acceptance checklist</h2>
   <div className="grid gap-x-6 lg:grid-cols-2">{assetAcceptance.map(t=><label key={t} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="shrink-0" checked={checked.includes(t)} onChange={e=>setChecked(v=>e.target.checked?[...v,t]:v.filter(x=>x!==t))}/>{t}</label>)}</div>
   <p className="text-xs text-muted-foreground">{checked.length} / {assetAcceptance.length} self-reviewed · not independently certified</p>
  </Card>
  <div className="flex flex-wrap gap-2">
   <Button asChild variant="outline" className="h-auto whitespace-normal"><Link to="/higher-self">Preview existing licensed human models</Link></Button>
   <Button asChild variant="outline"><Link to="/world-builder">Open World Builder</Link></Button>
  </div>
 </div></main>;
}
