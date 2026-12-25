import {CommunityParticipation} from '../components/community/CommunityParticipation';
import {Link,useNavigate} from 'react-router-dom';
import {ExternalLink,Globe2,MapPin,Target} from 'lucide-react';
import {InPlace,SidePanel} from '../components/kit/InPlace';
import {Button} from '../components/ui/button';
import {useNodeCatalog} from '../hooks/useNodes';
import {usePlayerCard} from '../hooks/usePlayerCard';
import {withCard} from '../character/card';
import {PRIVATE_SOURCE,worldsOf,worldEnterPath} from '../data/communities';
import {LemuriaJoin} from '../components/community/LemuriaJoin';
import {LEMURIA_ID} from '../lib/playground/lemuria-membership';
import {useId,useState} from 'react';
import {useNarrow} from '../hooks/useNarrow';
import {Glyph} from '../components/theme/Glyph';
import {worldFor} from '../lib/playground/worlds';
import {WorldCards} from '../components/community/WorldCards';
import {Chip,stageKind} from '../components/kit/Chip';
import {LoadingCards,ErrorNote} from '../components/kit/Status';
import {MembersGate} from '../components/kit/MembersGate';
import {useMyCommunities} from '../hooks/useCommunityParticipation';
import {REGIONS} from '../components/globe/GlobeFilters';
import {outlineIds} from '../components/globe/CommunityOutlines';

const EMOJI:Record<string,string>={network:'🌍',property:'🏡',community:'🌱'};
// Beside the globe: a column on the right edge, on a phone the lower part of the page. `inline`: opened inside a list (Explore).
// `page`: the card is the page itself (/node/:id), so the phone's Back leaves it like any page.

type Tab='about'|'places'|'missions'|'join';
const SOFT='rounded-2xl border border-[color-mix(in_srgb,var(--pg-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--pg-text)_5%,transparent)] p-3';
// Private until Paul decides: show this source as text, never as a link that 404s.

function Sigil(){return <svg viewBox="0 0 100 100" className="h-11 w-11 shrink-0 text-[var(--pg-accent)] sm:h-14 sm:w-14" aria-hidden fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" strokeWidth="2"/><circle cx="50" cy="50" r="38" strokeWidth="1" opacity=".7"/>{[0,1,2,3,4,5].map(i=><circle key={i} cx={50+12*Math.cos(i*Math.PI/3)} cy={50+12*Math.sin(i*Math.PI/3)} r="12" strokeWidth="1.2"/>)}<circle cx="50" cy="50" r="12" strokeWidth="1.2"/><circle cx="50" cy="50" r="3" fill="currentColor"/></svg>}

export default function NodeDetail({id,onClose,inline,page}:{id:string;onClose:()=>void;inline?:boolean;page?:boolean}){
 const {nodes,status}=useNodeCatalog();const navigate=useNavigate();const player=usePlayerCard();const narrow=useNarrow();const node=nodes.find(n=>n.id===id);
 const parent=node?.parent?nodes.find(n=>n.id===node.parent):undefined;
 const places=nodes.filter(n=>n.parent===id&&!n.online);
 const registry=Boolean(node&&(node.parent||places.length||node.worldsUrl));
 const mine=useMyCommunities().data.find(m=>m.id===id||m.id===node?.parent);const member=Boolean(mine);
 const region=REGIONS.find(([v])=>v===node?.region)?.[1];
 const site=node?.officialUrl??node?.website??(node?.url&&!node.url.startsWith('/')?node.url:undefined);
 // Taking part (worlds, the walkable map, missions) is for members once Rule 2 switches on; the lock is off for now.
 const join=<p className={SOFT+' text-sm'}>Join {node?.name??'this community'} to take part in its worlds and missions.</p>;
 const label=(node?.name||'Community')+' card';
 // #join (a link from Lemuria and the sign-in return) opens the Join tab.
 const [tab,setTab]=useState<Tab>(()=>typeof window!=='undefined'&&window.location.hash==='#join'?'join':'about');
 const tabId=useId();
 // On a phone the card first shows only its head; choosing a tab opens it full, so what was chosen is in view.
 const [grow,setGrow]=useState(0);
 const choose=(t:Tab)=>{setTab(t);setGrow(n=>n+1)};
 const has={places:Boolean(parent||places.length||worldsOf(id).length||node?.mapUrl||node?.worldsUrl||!node?.online)};
 const tabs:[Tab,string][]=[['about','About'],...(has.places?[['places','Places'] as [Tab,string]]:[]),['missions','Missions'],['join','Join']];
 const shown:Tab=tabs.some(t=>t[0]===tab)?tab:'about';
 const enter=node&&worldFor(node.id)?<MembersGate member={member} joinPrompt={null}><Button asChild className="w-full"><Link onClick={onClose} to="/enter/lemuria"><span aria-hidden><Glyph e="🌎"/></span>Enter Lemuria Worlds</Link></Button></MembersGate>:null;
 const body=<>
  <header className="flex items-center gap-3 pr-12 text-left"><span className="relative"><Sigil/>{node&&<span className="absolute inset-0 grid place-items-center text-xl" aria-hidden><Glyph e={EMOJI[node.node_type??'']??'✨'}/></span>}</span><div className="min-w-0"><h2 className="pg-heading text-xl leading-tight sm:text-2xl">{node?.name||'Community'}</h2><div className="mt-0.5 text-sm sm:mt-1">{node?<Chip kind={stageKind(node)}/>:status==='loading'?'Loading community…':'Community not found'}</div></div></header>
  {!node&&<div className="mt-5">{status==='loading'?<LoadingCards count={2} label="Loading community…"/>:<ErrorNote title="This community could not be found.">The link may be old. The globe and the other communities still work.</ErrorNote>}</div>}
  {node&&<div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
   {mine&&<p data-member className={SOFT+' text-sm font-medium'}>You are a member of {mine.name}.</p>}
   {enter}
   {/* The card's four tabs: the story, where it is, what to do, and how to join. */}
   <div role="tablist" aria-label={node.name+' card'} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-[color-mix(in_srgb,var(--pg-text)_6%,transparent)] p-1">
    {tabs.map(([t,l])=><button key={t} type="button" role="tab" id={tabId+t} aria-selected={shown===t} aria-controls={tabId+t+'-panel'} onClick={()=>choose(t)} className={'min-h-11 rounded-full px-2 text-sm font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] '+(shown===t?'bg-[var(--pg-card)] shadow-sm':'text-muted-foreground hover:text-[var(--pg-text)]')}>{l}</button>)}
   </div>
   <div role="tabpanel" id={tabId+shown+'-panel'} aria-labelledby={tabId+shown} className="space-y-4">
   {shown==='about'&&<>
    {node.stage&&<p className="text-sm font-medium">{node.stage}</p>}
    <section className="space-y-1.5"><h3 className="pg-heading text-lg">{node.node_type==='property'?'About the land':'The vision'}</h3>{node.description?<p>{node.description}</p>:<p className="text-sm text-muted-foreground">No vision written here yet.{node.listed?' This place was listed from a public map and has not told its story on Playground.':''}</p>}
    {node.mission&&<p className={SOFT}>{node.mission}</p>}</section>
    {node.listed&&<p className={SOFT+' border-dashed text-sm'}>Listed from a public map. Nobody from this place has claimed it on Playground yet, so nothing here is verified.</p>}
    {node.status==='proposal'&&<p className={SOFT+' text-sm'}>Proposal only. No private land access or on-site missions authorized.</p>}
    {site&&<Button asChild variant="outline" className="w-full"><a href={site} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" aria-hidden/>{node.officialUrl?'Official site':'Website'}</a></Button>}
    {node.source_url&&<p className="text-sm">{node.source_url.startsWith(PRIVATE_SOURCE)?<span>{node.attribution??'Source: EcoVillage-map by Sacred Rebel, Apache-2.0'}</span>:<a href={node.source_url} target="_blank" rel="noreferrer" className="underline">Public provenance source</a>}{node.attribution&&!node.source_url.startsWith(PRIVATE_SOURCE)&&<span className="block text-xs text-muted-foreground">{node.attribution}</span>}</p>}
   </>}
   {shown==='places'&&<>
    <section className="space-y-1.5"><h3 className="pg-heading text-lg">Where it is</h3>
    {parent&&<p className="text-sm">Part of <Link className="underline font-medium" to={'/node/'+parent.id}>{parent.name}</Link></p>}
    {!node.online&&region&&region!=='All regions'&&<p className="text-sm">{region}{node.region!=='global'&&` · ${node.lat.toFixed(3)}, ${node.lng.toFixed(3)}`}</p>}
    <p className="flex gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0 mt-0.5" aria-hidden/>{node.online?'Online community: no physical place, so it floats above the globe in a ring.':registry?'Placed at the property centre from the public EcoVillage map; not a surveyed point or a live presence.':'Regional placement only, not a surveyed location or live presence.'}</p>
    {outlineIds.has(node.id)&&<p className="text-sm text-muted-foreground">Zoom in on the globe to see its recorded property lines (from the EcoVillage map).</p>}</section>
    {places.length>0&&<section className="space-y-2"><h3 className="font-semibold">Places in {node.name}</h3><ul className="space-y-2">{places.map(p=><li key={p.id}><Link to={'/node/'+p.id} className="block rounded-2xl border border-[color-mix(in_srgb,var(--pg-accent)_25%,transparent)] p-2.5 text-sm hover:bg-accent"><span className="font-medium">{p.name}</span> <span className="text-xs uppercase tracking-wider text-muted-foreground">{p.status}</span><span className="block text-xs text-muted-foreground">{p.stage}</span></Link></li>)}</ul></section>}
    <MembersGate member={member} joinPrompt={join}>
    {(node.mapUrl||node.worldsUrl)&&<div className="text-center"><p className="flex flex-wrap justify-center gap-x-4 text-sm">
     {node.mapUrl&&<a className="inline-flex min-h-11 items-center gap-1.5 underline" href={withCard(node.mapUrl,player.card)} target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden/>Walk the Black Mountain map</a>}
     {node.worldsUrl&&<a className="inline-flex min-h-11 items-center gap-1.5 underline" href={withCard(node.worldsUrl,player.card)} target="_blank" rel="noreferrer"><Globe2 className="h-4 w-4" aria-hidden/>Open {node.name} Worlds in a new tab</a>}</p>
     {node.mapUrl&&<p className="text-xs text-muted-foreground">Real ground, concept buildings.</p>}
     <p className="text-xs text-muted-foreground">These open in a new tab with your character.{worldFor(node.id)&&node.mapUrl?' Inside Enter, the map is the Map button in the Playground bar.':''}</p></div>}
    {id==='lemuria'&&<section className="space-y-2"><h3 className="font-semibold">Lemuria's seven worlds</h3><WorldCards compact/></section>}
    {worldsOf(id).length>0&&<section className="space-y-1"><h3 className="text-sm font-medium">Walk in here, inside Playground</h3><ul className="flex flex-wrap gap-1.5">{worldsOf(id).map(w=><li key={w.id}><Link onClick={onClose} to={worldEnterPath(w)} className="inline-flex min-h-11 items-center rounded-full border px-3 text-sm hover:border-primary">{w.name}</Link></li>)}</ul></section>}
    </MembersGate>
   </>}
   {shown==='missions'&&<MembersGate member={member} joinPrompt={join}>
    {registry||node.online?<Button asChild variant="outline" className="w-full"><Link onClick={onClose} to="/missions"><Target className="h-4 w-4" aria-hidden/>Missions</Link></Button>
     :<Button asChild variant={worldFor(node.id)?'outline':'default'} className="w-full"><Link onClick={onClose} to={'/missions?region='+encodeURIComponent(node.region)}>Discover regional missions</Link></Button>}
    {registry&&<p className="text-xs text-muted-foreground">The missions page does not filter by community yet; it shows the whole draft library.</p>}
    {registry&&!node.online&&<Link onClick={onClose} className="inline-flex min-h-11 items-center text-sm underline" to={'/missions?region='+encodeURIComponent(node.region)}>Regional missions (not site access)</Link>}
   </MembersGate>}
   {shown==='join'&&<>
    {!node.officialUrl&&node.url?.startsWith('/')&&<Button variant="outline" className="w-full" onClick={()=>{onClose();navigate(node.url!)}}>Enter portal</Button>}
    {node.id===LEMURIA_ID&&<LemuriaJoin onClose={onClose}/>}
    {!node.parent&&node.status!=="demo"&&node.id!==LEMURIA_ID&&<CommunityParticipation id={node.id} enabled={status==='published'&&node.status==='verified'&&(node.node_type==='community'||node.node_type==='network')} onClose={onClose}/>}
    {(node.parent||node.status==='demo')&&node.id!==LEMURIA_ID&&!(node.url?.startsWith('/'))&&<p className="text-sm text-muted-foreground">{parent?<>Join through <Link className="underline" to={'/node/'+parent.id}>{parent.name}</Link>.</>:'This is a demo card, so it cannot be joined.'}</p>}
   </>}
   </div>
  </div>}
  </>;
 return inline?<InPlace label={label} onClose={onClose} className="pg-in-place relative scroll-mt-4 rounded-3xl border border-primary/50 bg-card p-4 sm:p-6">{body}</InPlace>
  :<SidePanel label={label} narrow={narrow} onClose={onClose} back={!page} grow={grow} className="border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] bg-[radial-gradient(130%_55%_at_50%_0%,color-mix(in_srgb,var(--pg-glow)_75%,var(--pg-card)),var(--pg-card)_72%)] text-foreground">{body}</SidePanel>
}
