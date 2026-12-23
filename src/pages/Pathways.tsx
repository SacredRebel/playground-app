// Evolve › Learning pathways: seven contextual pathways over the existing mission library.
// Three things stay visibly separate: virtual exploration (never XP), draft learning previews
// (never open for contribution) and steward-published missions from the live mission service.
import {useEffect,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {BasisBadge} from '../components/guide/PersonalGuide';
import {Page} from '../components/kit/Page';
import {Glyph} from '../components/theme/Glyph';
import {Button} from '../components/ui/button';
import {adapter,isPreview,type MissionSummary} from '../lib/playground/adapter';
import {canEnterContribution,contributionLabel,learningMissions,pathwayMissionCount,pathways,type Pathway} from '../lib/playground/learning-paths';

const ring='focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]';
const chip='inline-flex min-h-11 items-center rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] px-4 py-2 text-sm hover:bg-[color-mix(in_srgb,var(--pg-accent)_12%,transparent)] '+ring;

type Live={kind:'off'}|{kind:'loading'}|{kind:'ready';items:MissionSummary[]}|{kind:'unavailable'};

// Published missions come only from the live service; the preview build has none to show.
function usePublished(p:Pathway):Live{
 const [state,setState]=useState<Live>(isPreview?{kind:'off'}:{kind:'loading'});
 useEffect(()=>{
  if(isPreview)return;let active=true;setState({kind:'loading'});
  Promise.all(p.categories.map(category=>adapter.listMissions({category,limit:6})))
   .then(pages=>{if(active)setState({kind:'ready',items:pages.flatMap(x=>x.items).filter(m=>canEnterContribution(m,'live-service'))})})
   .catch(()=>{if(active)setState({kind:'unavailable'})});
  return()=>{active=false};
 },[p]);
 return state;
}

function PathwayCard({p}:{p:Pathway}){
 const live=usePublished(p);const previews=learningMissions(p.id,4);const label=contributionLabel({status:'draft'},'catalog-preview');
 return <section id={p.id} aria-labelledby={p.id+'-title'} className="scroll-mt-24 space-y-5 rounded-[2rem] border border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] bg-card p-5 sm:p-7">
  <header className="space-y-2"><p aria-hidden className="text-3xl"><Glyph e={p.emoji}/></p><h2 id={p.id+'-title'} className="text-2xl font-semibold" style={{fontFamily:'var(--pg-heading-font)'}}>{p.label}</h2>
   <div className="flex flex-wrap items-center gap-2"><BasisBadge basis="suggestion"/><span className="text-xs text-muted-foreground">Learning note · {pathwayMissionCount(p.id)} related missions in the library</span></div>
   <p className="leading-relaxed">{p.overview}</p></header>
  <div className="grid gap-4 lg:grid-cols-3">
   <div className="space-y-2 rounded-3xl bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)] p-4"><h3 className="font-semibold">1 · Explore virtually</h3><p className="text-xs text-muted-foreground">Virtual and simulated — never verified XP.</p><div className="flex flex-wrap gap-2">{p.virtual.map(v=><Link key={v.to} className={chip} to={v.to}>{v.label}</Link>)}{p.practice&&<Link className={chip} to={p.practice.to}>{p.practice.label}</Link>}</div></div>
   <div className="space-y-2 rounded-3xl bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)] p-4"><h3 className="font-semibold">2 · Learn from the library</h3><p className="text-xs text-muted-foreground">{label.text}.</p><ul className="space-y-1">{previews.map(m=><li key={m.id}><Link className={'flex min-h-11 flex-col justify-center py-1 '+ring} to={'/missions/'+m.id+'?version='+m.version+'&draft=1'}><span className="underline underline-offset-4">{m.title}</span><span className="text-xs text-muted-foreground">{m.difficulty} · {m.expectedMinutes} min</span></Link></li>)}</ul></div>
   <div className="space-y-2 rounded-3xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] p-4"><h3 className="font-semibold">3 · Contribute for real</h3><p className="text-xs text-muted-foreground">Only missions a steward has published. Evidence stays private; an independent steward reviews it before any verified XP.</p>
    {live.kind==='off'?<p className="text-sm">No mission service is connected in this preview, so nothing is open for contribution here.</p>
     :live.kind==='loading'?<p role="status" className="text-sm">Checking published missions…</p>
     :live.kind==='unavailable'?<p role="status" className="text-sm">Published missions could not be loaded. Learning previews remain available.</p>
     :live.items.length?<ul className="space-y-1">{live.items.map(m=><li key={m.id+':'+m.version}><Link className={'inline-flex min-h-11 items-center underline '+ring} to={'/missions/'+m.id+'?version='+m.version}>{m.title}</Link></li>)}</ul>
     :<p className="text-sm">No published missions on this pathway yet.</p>}
    <Button asChild className="h-auto whitespace-normal text-center"><Link to={'/missions?category='+p.categories[0]}>Browse {p.label.toLowerCase()} missions</Link></Button></div>
  </div>
 </section>;
}

export default function Pathways(){
 const {hash}=useLocation();
 const shown=pathways.some(p=>p.id===hash.slice(1))?hash.slice(1):pathways[0].id;
 return <Page eyebrow="Evolve · Learning pathways" emoji="🌿" title="Learn, then regenerate" purpose="Seven pathways from virtual exploration to real, independently reviewed contribution.">
  {/* One pathway at a time: the chips choose it (#id); the others render when chosen, so their identical texts are not in the page seven times. */}
  <nav aria-label="Pathways" className="flex flex-wrap gap-2">{pathways.map(p=><Link key={p.id} to={{hash:p.id}} replace aria-current={p.id===shown?'page':undefined} className={chip+(p.id===shown?' bg-[color-mix(in_srgb,var(--pg-accent)_18%,transparent)] font-semibold':'')}><Glyph e={p.emoji}/>&nbsp;{p.label}</Link>)}</nav>
  <p role="note" className="rounded-2xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] px-4 py-3 text-sm">Nothing on this page awards XP, issues rewards or records an ecological outcome. Verified progress appears in Evolution only after an independent steward review.</p>
  {pathways.filter(p=>p.id===shown).map(p=><PathwayCard key={p.id} p={p}/>)}
 </Page>;
}
