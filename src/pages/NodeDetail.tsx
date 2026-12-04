import {CommunityParticipation} from '../components/community/CommunityParticipation';
import {Link,useNavigate} from 'react-router-dom';
import {ExternalLink,Globe2,MapPin,Target} from 'lucide-react';
import {Sheet,SheetContent,SheetHeader,SheetTitle,SheetDescription} from '../components/ui/sheet';
import {Button} from '../components/ui/button';
import {useNodeCatalog} from '../hooks/useNodes';
import {useEffect,useState} from 'react';
import {Glyph} from '../components/theme/Glyph';

const EMOJI:Record<string,string>={network:'🌍',property:'🏡',community:'🌱'};
// Phones get a bottom sheet; wider screens a side sheet.
function useNarrow(){const q='(max-width: 639px)';const [n,setN]=useState(()=>typeof window!=='undefined'&&window.matchMedia(q).matches);useEffect(()=>{const m=window.matchMedia(q),f=()=>setN(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);return n}

const STATUS_STYLE:Record<string,string>={verified:'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300',concept:'bg-sky-600/15 text-sky-700 dark:text-sky-300',proposal:'bg-amber-600/15 text-amber-800 dark:text-amber-300',demo:'bg-muted text-muted-foreground'};

function Sigil(){return <svg viewBox="0 0 100 100" className="h-14 w-14 shrink-0 text-[var(--pg-accent)]" aria-hidden fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" strokeWidth="2"/><circle cx="50" cy="50" r="38" strokeWidth="1" opacity=".7"/>{[0,1,2,3,4,5].map(i=><circle key={i} cx={50+12*Math.cos(i*Math.PI/3)} cy={50+12*Math.sin(i*Math.PI/3)} r="12" strokeWidth="1.2"/>)}<circle cx="50" cy="50" r="12" strokeWidth="1.2"/><circle cx="50" cy="50" r="3" fill="currentColor"/></svg>}

export default function NodeDetail({id,onClose}:{id:string;onClose:()=>void}){
 const {nodes,status}=useNodeCatalog();const navigate=useNavigate();const narrow=useNarrow();const node=nodes.find(n=>n.id===id);
 const parent=node?.parent?nodes.find(n=>n.id===node.parent):undefined;
 const places=nodes.filter(n=>n.parent===id);
 const registry=Boolean(node&&(node.parent||places.length||node.worldsUrl));
 return <Sheet open onOpenChange={v=>{if(!v)onClose()}}><SheetContent side={narrow?'bottom':'right'} className={'z-[110] overflow-y-auto '+(narrow?'max-h-[86dvh] rounded-t-[2rem] pb-8':'w-[min(95vw,430px)] rounded-l-[2rem]')}>{narrow&&<div className="mx-auto -mt-2 mb-3 h-1.5 w-12 rounded-full bg-[color-mix(in_srgb,var(--pg-text)_25%,transparent)]" aria-hidden/>}
  <SheetHeader className="pr-5 text-left"><div className="flex items-center gap-3"><span className="relative"><Sigil/>{node&&<span className="absolute inset-0 grid place-items-center text-xl" aria-hidden><Glyph e={EMOJI[node.node_type??'']??'✨'}/></span>}</span><div className="min-w-0"><SheetTitle className="text-2xl">{node?.name||'Community'}</SheetTitle><SheetDescription>{node?node.listed?<span className="mt-1 inline-block rounded-full border border-dashed px-2.5 py-0.5 text-xs font-semibold">Listed · not verified</span>:<span className={'mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider '+(STATUS_STYLE[node.status]??'')}>{node.status}</span>:status==='loading'?'Loading community…':'Community unavailable'}</SheetDescription></div></div></SheetHeader>
  {node&&<div className="mt-5 space-y-4">
   {node.stage&&<p className="text-sm font-medium">{node.stage}</p>}
   <p>{node.description}</p>
   {node.mission&&<p className="rounded-xl border bg-card p-3">{node.mission}</p>}
   {parent&&<p className="text-sm">Part of <Link className="underline font-medium" to={'/node/'+parent.id}>{parent.name}</Link></p>}
   <p className="flex gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0 mt-0.5" aria-hidden/>{registry?'Placed at the property centre from the public EcoVillage map; not a surveyed point or a live presence.':'Regional placement only, not a surveyed location or live presence.'}</p>
   {node.listed&&<p className="rounded-2xl border border-dashed p-3 text-sm">Listed from a public map. Nobody from this place has claimed it on Playground yet, so nothing here is verified.</p>}
   {node.status==='proposal'&&<p className="rounded-lg border p-3 text-sm">Proposal only. No private land access or on-site missions authorized.</p>}
   {node.worldsUrl&&<Button asChild className="w-full"><a href={node.worldsUrl} target="_blank" rel="noreferrer"><Globe2 className="h-4 w-4" aria-hidden/>{`Enter ${node.name} Worlds`}</a></Button>}
   {node.officialUrl&&<Button asChild variant="outline" className="w-full"><a href={node.officialUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" aria-hidden/>Official site</a></Button>}
   {registry?<Button asChild variant="outline" className="w-full"><Link onClick={onClose} to="/missions"><Target className="h-4 w-4" aria-hidden/>Missions</Link></Button>
    :<Button asChild className="w-full"><Link onClick={onClose} to={'/missions?region='+encodeURIComponent(node.region)}>Discover regional missions</Link></Button>}
   {registry&&<p className="text-xs text-muted-foreground">The missions page does not filter by community yet; it shows the whole draft library.</p>}
   {!node.officialUrl&&node.url&&(node.url.startsWith('/')?<Button variant="outline" className="w-full" onClick={()=>{onClose();navigate(node.url!)}}>Enter portal</Button>:<Button asChild variant="outline" className="w-full"><a href={node.url} target="_blank" rel="noreferrer">Visit website</a></Button>)}
   {!node.parent&&node.status!=="demo"&&<CommunityParticipation id={node.id} enabled={status==='published'&&node.status==='verified'&&(node.node_type==='community'||node.node_type==='network')} onClose={onClose}/>}
   {places.length>0&&<section className="space-y-2"><h3 className="font-semibold">Places in {node.name}</h3><ul className="space-y-2">{places.map(p=><li key={p.id}><Link to={'/node/'+p.id} className="block rounded-lg border p-2 text-sm hover:bg-accent"><span className="font-medium">{p.name}</span> <span className="text-xs uppercase tracking-wider text-muted-foreground">{p.status}</span><span className="block text-xs text-muted-foreground">{p.stage}</span></Link></li>)}</ul></section>}
   {node.website&&<Button asChild variant="outline" className="w-full"><a href={node.website} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" aria-hidden/>Website</a></Button>}
   {node.source_url&&<p className="text-sm"><a href={node.source_url} target="_blank" rel="noreferrer" className="underline">Public provenance source</a>{node.attribution&&<span className="block text-xs text-muted-foreground">{node.attribution}</span>}</p>}
  </div>}
 </SheetContent></Sheet>
}
