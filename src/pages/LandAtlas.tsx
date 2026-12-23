import {lazy,Suspense,useState} from 'react';
import {CommunityCard} from '../components/explore/CommunityCard';
const NodeDetail=lazy(()=>import('./NodeDetail'));
import {Link} from 'react-router-dom';
import {EmptyState,Page} from '../components/kit/Page';
import {Fold} from '../components/kit/Section';
import {CONTROL,Field} from '../components/kit/Field';
import Globe3D from '../components/Globe3D';
import {SceneSafe} from '../components/kit/SceneSafe';
import {Button} from '../components/ui/button';
import {areas,checks,mapsUrl,earthCsv} from '../lib/playground/land-atlas';
import {useNodeCatalog,type Node} from '../hooks/useNodes';

const LINK='inline-flex min-h-11 items-center text-sm underline underline-offset-4';

export default function LandAtlas(){
 const {nodes,status}=useNodeCatalog();
 const [card,setCard]=useState<string|null>(null);
 const [layer,setLayer]=useState<'research'|'communities'>('research'),[selected,setSelected]=useState(areas[0]?.id??'');
 const markers:Node[]=layer==='research'?areas.map(a=>({id:a.id,name:a.name,lat:a.lat,lng:a.lng,status:a.kind==='proposal'?'proposal':'concept',region:a.region})):nodes;
 const area=layer==='research'?areas.find(a=>a.id===selected):undefined;
 const community=layer==='communities'?nodes.find(n=>n.id===selected):undefined;
 function change(next:'research'|'communities'){setLayer(next);setSelected(next==='research'?(areas[0]?.id??''):nodes[0]?.id??'')}
 function exportEarth(){const url=URL.createObjectURL(new Blob([earthCsv()],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='playground-public-research-regions.csv';a.click();URL.revokeObjectURL(url)}
 const tab=(on:boolean)=>on?'border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_18%,transparent)] font-semibold':'';
 return <Page emoji="🗺️" eyebrow="Land discovery atlas" title="Land atlas" purpose="Explore proposed future spaces before acquisition. No restricted cultural locations, exact private parcels, ownership or access are published.">
  <div className="flex flex-wrap gap-2">
   <Button variant="outline" aria-pressed={layer==='research'} className={tab(layer==='research')} onClick={()=>change('research')}>Land research</Button>
   <Button variant="outline" aria-pressed={layer==='communities'} className={tab(layer==='communities')} onClick={()=>change('communities')}>Communities</Button>
  </div>
  <div className="grid gap-4 lg:grid-cols-2">
   <div className="min-w-0 space-y-3 lg:self-start">
    <Field id="atlas-place" label={'Select a '+(layer==='research'?'research area':'community')}>
     <select id="atlas-place" className={CONTROL} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a marker</option>{markers.map(n=><option key={n.id} value={n.id}>{n.name} · {n.status}</option>)}</select>
    </Field>
    <div className="relative h-[min(44vh,420px)] min-h-64 overflow-hidden rounded-3xl border"><SceneSafe what="The globe" fallback={<p className="text-sm">Choose a place in the list above instead.</p>}><Globe3D nodes={markers} onSelect={setSelected}/></SceneSafe></div>
    {layer==='communities'&&<p className="text-sm text-muted-foreground">{status==='published'?'Published cards; no live presence implied.':'Labeled preview cards.'}</p>}
   </div>
   <div className="min-w-0 space-y-3 lg:self-start" aria-live="polite">
    {area&&<article className="min-w-0 space-y-3 rounded-3xl border bg-card p-5">
     <h2 className="text-xl font-semibold">{area.name}</h2>
     <p>{area.kind==='proposal'?'Project-backed proposal, regional town marker only. No ownership, current availability or access confirmed.':'Exploratory region only; no parcel identified.'}</p>
     <Button asChild className="h-auto whitespace-normal text-center"><a href={mapsUrl(area.query)} target="_blank" rel="noopener noreferrer">Research area in Google Maps ↗</a></Button>
     <div className="flex flex-col items-start">
      <a className={LINK} href="https://earth.google.com/web/" target="_blank" rel="noopener noreferrer">Open Google Earth for terrain research ↗</a>
      <Link className={LINK} to={'/missions?category=land&region='+area.region}>Land research missions</Link>
     </div>
     <Button variant="outline" className="h-auto w-full whitespace-normal text-center sm:w-auto" onClick={exportEarth}>Export public research regions for Google Earth (CSV)</Button>
     <Fold title="Due diligence — all checks pending" count={checks.length}>{checks.map(c=><p key={c} className="text-sm">○ {c}</p>)}</Fold>
    </article>}
    {/* The same community card as Explore, with its details in place. */}
    {community&&<div className="space-y-3">
     <CommunityCard n={community} open={card===community.id} onToggle={()=>setCard(c=>c===community.id?null:community.id)}/>
     {card===community.id&&<Suspense fallback={null}><NodeDetail inline key={community.id} id={community.id} onClose={()=>setCard(null)}/></Suspense>}
     <Link className={LINK} to="/communities">View community directory</Link>
    </div>}
    {!area&&!community&&<EmptyState emoji="🗺️" title={layer==='research'?'No area chosen':'No community chosen'}>Choose a marker on the globe or in the list.</EmptyState>}
    <p className="text-sm text-muted-foreground">Exact acquisition leads belong in a restricted diligence register. Maps are research tools, not evidence of permission or ownership.</p>
   </div>
  </div>
 </Page>;
}
