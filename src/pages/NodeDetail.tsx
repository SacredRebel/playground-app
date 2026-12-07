import {CommunityParticipation} from '../components/community/CommunityParticipation';
import {Link,useNavigate} from 'react-router-dom';
import {ExternalLink,Globe2,MapPin,Target} from 'lucide-react';
import {SheetHeader,SheetTitle,SheetDescription} from '../components/ui/sheet';
import {FloatingCard} from '../components/kit/FloatingCard';
import {Button} from '../components/ui/button';
import {useNodeCatalog} from '../hooks/useNodes';
import {useEffect,useState} from 'react';
import {Glyph} from '../components/theme/Glyph';
import {worldFor} from '../lib/playground/worlds';
import {WorldCards} from '../components/community/WorldCards';

const EMOJI:Record<string,string>={network:'🌍',property:'🏡',community:'🌱'};
// Phones get a bottom sheet you can drag; wider screens a card floating above the globe, moved by dragging.
function useNarrow(){const q='(max-width: 639px)';const [n,setN]=useState(()=>typeof window!=='undefined'&&window.matchMedia(q).matches);useEffect(()=>{const m=window.matchMedia(q),f=()=>setN(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);return n}

// Status chips tinted in the theme's own ink, so they read on dark and light themes alike.
const STATUS_DOT:Record<string,string>={verified:'#39846b',concept:'#4c7299',proposal:'#a97d3e',demo:'#777777'};
const SOFT='rounded-2xl border border-[color-mix(in_srgb,var(--pg-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--pg-text)_5%,transparent)] p-3';
// Private until Paul decides: show this source as text, never as a link that 404s.
const PRIVATE_SOURCE='https://github.com/SacredRebel/EcoVillage-map';

function Sigil(){return <svg viewBox="0 0 100 100" className="h-14 w-14 shrink-0 text-[var(--pg-accent)]" aria-hidden fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" strokeWidth="2"/><circle cx="50" cy="50" r="38" strokeWidth="1" opacity=".7"/>{[0,1,2,3,4,5].map(i=><circle key={i} cx={50+12*Math.cos(i*Math.PI/3)} cy={50+12*Math.sin(i*Math.PI/3)} r="12" strokeWidth="1.2"/>)}<circle cx="50" cy="50" r="12" strokeWidth="1.2"/><circle cx="50" cy="50" r="3" fill="currentColor"/></svg>}

export default function NodeDetail({id,onClose}:{id:string;onClose:()=>void}){
 const {nodes,status}=useNodeCatalog();const navigate=useNavigate();const narrow=useNarrow();const node=nodes.find(n=>n.id===id);
 const parent=node?.parent?nodes.find(n=>n.id===node.parent):undefined;
 const places=nodes.filter(n=>n.parent===id&&!n.online);
 const registry=Boolean(node&&(node.parent||places.length||node.worldsUrl));
 return <FloatingCard narrow={narrow} onClose={onClose} className={'border border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] bg-[radial-gradient(130%_55%_at_50%_0%,color-mix(in_srgb,var(--pg-glow)_75%,var(--pg-card)),var(--pg-card)_72%)] text-foreground shadow-[0_0_60px_-12px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)]'}>
  <SheetHeader data-drag className="pr-12 text-left"><div className="flex items-center gap-3"><span className="relative"><Sigil/>{node&&<span className="absolute inset-0 grid place-items-center text-xl" aria-hidden><Glyph e={EMOJI[node.node_type??'']??'✨'}/></span>}</span><div className="min-w-0"><SheetTitle className="text-2xl font-semibold" style={{fontFamily:'var(--pg-heading-font)'}}>{node?.name||'Community'}</SheetTitle><SheetDescription>{node?node.listed?<span className="mt-1 inline-block rounded-full border border-dashed px-2.5 py-0.5 text-xs font-semibold">Listed · not verified</span>:<span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] px-2.5 py-0.5 text-xs font-semibold capitalize text-foreground"><span className="h-1.5 w-1.5 rounded-full" style={{background:STATUS_DOT[node.status]}} aria-hidden/>{node.status}</span>:status==='loading'?'Loading community…':'Community unavailable'}</SheetDescription></div></div></SheetHeader>
  {node&&<div className="mt-5 space-y-4">
   {node.stage&&<p className="text-sm font-medium">{node.stage}</p>}
   <p>{node.description}</p>
   {node.mission&&<p className={SOFT}>{node.mission}</p>}
   {parent&&<p className="text-sm">Part of <Link className="underline font-medium" to={'/node/'+parent.id}>{parent.name}</Link></p>}
   <p className="flex gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0 mt-0.5" aria-hidden/>{node.online?'Online community: no physical place, so it floats above the globe in a ring.':registry?'Placed at the property centre from the public EcoVillage map; not a surveyed point or a live presence.':'Regional placement only, not a surveyed location or live presence.'}</p>
   {node.listed&&<p className={SOFT+' border-dashed text-sm'}>Listed from a public map. Nobody from this place has claimed it on Playground yet, so nothing here is verified.</p>}
   {node.status==='proposal'&&<p className={SOFT+' text-sm'}>Proposal only. No private land access or on-site missions authorized.</p>}
   {worldFor(node.id)&&<Button asChild className="w-full"><Link onClick={onClose} to="/enter/lemuria"><span aria-hidden><Glyph e="🌎"/></span>Enter Lemuria Worlds</Link></Button>}
   {node.mapUrl&&<Button asChild variant="outline" className="w-full"><a href={node.mapUrl} target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden/>Walk the Black Mountain map (real ground, concept buildings)</a></Button>}
   {node.worldsUrl&&<Button asChild variant="outline" className="w-full"><a href={node.worldsUrl} target="_blank" rel="noreferrer"><Globe2 className="h-4 w-4" aria-hidden/>Open {node.name} Worlds in a new tab</a></Button>}
   {node.officialUrl&&<Button asChild variant="outline" className="w-full"><a href={node.officialUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" aria-hidden/>Official site</a></Button>}
   {id==='lemuria'&&<section className="space-y-2"><h3 className="font-semibold">Lemuria's seven worlds</h3><WorldCards compact/></section>}
   {registry||node.online?<Button asChild variant="outline" className="w-full"><Link onClick={onClose} to="/missions"><Target className="h-4 w-4" aria-hidden/>Missions</Link></Button>
    :<Button asChild className="w-full"><Link onClick={onClose} to={'/missions?region='+encodeURIComponent(node.region)}>Discover regional missions</Link></Button>}
   {registry&&<p className="text-xs text-muted-foreground">The missions page does not filter by community yet; it shows the whole draft library.</p>}
   {!node.officialUrl&&node.url&&(node.url.startsWith('/')?<Button variant="outline" className="w-full" onClick={()=>{onClose();navigate(node.url!)}}>Enter portal</Button>:<Button asChild variant="outline" className="w-full"><a href={node.url} target="_blank" rel="noreferrer">Visit website</a></Button>)}
   {!node.parent&&node.status!=="demo"&&<CommunityParticipation id={node.id} enabled={status==='published'&&node.status==='verified'&&(node.node_type==='community'||node.node_type==='network')} onClose={onClose}/>}
   {places.length>0&&<section className="space-y-2"><h3 className="font-semibold">Places in {node.name}</h3><ul className="space-y-2">{places.map(p=><li key={p.id}><Link to={'/node/'+p.id} className="block rounded-2xl border border-[color-mix(in_srgb,var(--pg-accent)_25%,transparent)] p-2.5 text-sm hover:bg-accent"><span className="font-medium">{p.name}</span> <span className="text-xs uppercase tracking-wider text-muted-foreground">{p.status}</span><span className="block text-xs text-muted-foreground">{p.stage}</span></Link></li>)}</ul></section>}
   {node.website&&<Button asChild variant="outline" className="w-full"><a href={node.website} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" aria-hidden/>Website</a></Button>}
   {node.source_url&&<p className="text-sm">{node.source_url.startsWith(PRIVATE_SOURCE)?<span>{node.attribution??'Source: EcoVillage-map by Sacred Rebel, Apache-2.0'}</span>:<a href={node.source_url} target="_blank" rel="noreferrer" className="underline">Public provenance source</a>}{node.attribution&&!node.source_url.startsWith(PRIVATE_SOURCE)&&<span className="block text-xs text-muted-foreground">{node.attribution}</span>}</p>}
  </div>}
 </FloatingCard>
}
