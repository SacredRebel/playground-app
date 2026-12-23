import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Page,EmptyState} from '../components/kit/Page';
import {Card} from '../components/kit/Section';
import {Glyph} from '../components/theme/Glyph';
import {Button} from '../components/ui/button';
import {backend} from '../lib/playground/client';
import {useIdentity} from '../contexts/IdentityContext';

type Team={id:string;title:string;region:string;verifiedCount:number|null};
type Campaign={id:string;title:string;description:string;starts_at:string;ends_at:string;region:string;verifiedCount:number|null};
type World={teams:Team[];campaigns:Campaign[];verifiedContributions:number|null;regionalImpact:{region:string;verifiedCount:number}[]};
const QUIET='inline-flex min-h-11 items-center text-sm underline underline-offset-4';
const KICKER='text-xs uppercase tracking-widest text-[var(--pg-accent)]';
const heading=(emoji:string,text:string)=><h2 className="text-lg font-semibold"><span aria-hidden className="mr-2 text-[var(--pg-accent)]"><Glyph e={emoji}/></span>{text}</h2>;

export default function WorldChallenges(){
 const {session,role}=useIdentity();const [world,setWorld]=useState<World|null>(null),[member,setMember]=useState<string|null>(null),[notice,setNotice]=useState('');
 async function load(){if(!backend)return;const r=await backend.rpc('game_world');if(r.error)setNotice(r.error.message);else setWorld(r.data as World);if(session){const m=await backend.from('team_members').select('team_id').eq('user_id',session.user.id).maybeSingle();if(!m.error)setMember(m.data?.team_id??null)}}
 useEffect(()=>{setMember(null);void load()},[session?.user.id]);
 async function join(id:string|null){if(!backend||!session)return;const r=await backend.rpc('join_team',{p_team:id});setNotice(r.error?r.error.message:'Team preference saved.');if(!r.error)await load()}

 return <Page emoji="🏆" eyebrow="Missions · together · Teams & seasonal challenges" title="Teams & seasons" purpose="Collaborate voluntarily. Only verified contributions count, not clicks, purchases or self-reports. Team credit is recorded once, at verification.">
  {!backend?<EmptyState emoji="🌙" title="Preview">No active teams, campaigns or verified impact data yet. Choose a mission from the library to start contributing.</EmptyState>
   :!world?<div className="space-y-2"><p role="status" className="text-sm text-muted-foreground">{notice?'Teams and seasons could not be loaded.':'Loading the world…'}</p>{notice&&<Button variant="outline" onClick={()=>{setNotice('');void load()}}>Try again</Button>}</div>:<>
   <section className="grid gap-3 sm:grid-cols-2">
    <Card><p className={KICKER}>Verified contributions</p><p className="mt-1 text-3xl font-semibold">{world.verifiedContributions===null?'—':world.verifiedContributions}</p>{world.verifiedContributions===null&&<p className="text-sm text-muted-foreground">Not enough contributors to report yet.</p>}{role==='admin'&&<Link className={QUIET} to="/challenge-admin">Manage teams and campaigns</Link>}</Card>
    <Card><p className={KICKER}>By region</p>{world.regionalImpact.length?<ul className="mt-1 space-y-1 text-sm">{world.regionalImpact.map(r=><li key={r.region}>{r.region} · {r.verifiedCount} verified missions</li>)}</ul>:<p className="mt-1 text-sm text-muted-foreground">Regions with fewer than ten contributors are not shown.</p>}</Card>
   </section>
   <section className="space-y-3">{heading('🤝','Open teams')}
    {world.teams.length?<div className="grid gap-3 sm:grid-cols-2">{world.teams.map(t=><Card key={t.id} className="space-y-2"><h3 className="font-semibold">{t.title}</h3><p className="text-sm text-muted-foreground">{t.region} · verified contributions: {t.verifiedCount??'not enough to report'}</p><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to={'/team/'+t.id}>Team missions</Link></Button>{session&&<Button variant="outline" onClick={()=>join(member===t.id?null:t.id)}>{member===t.id?'Leave team':'Join team'}</Button>}</div></Card>)}</div>
     :<EmptyState emoji="🤝" title="No open teams yet">Teams appear here once a steward publishes them. Until then, choose a mission from the library.</EmptyState>}
   </section>
   <section className="space-y-3">{heading('🌿','Current campaigns')}
    {world.campaigns.length?<div className="grid gap-3 sm:grid-cols-2">{world.campaigns.map(c=><Card key={c.id} className="space-y-2"><h3 className="font-semibold">{c.title}</h3><p className="max-w-prose text-sm">{c.description}</p><p className="text-sm text-muted-foreground">{c.region} · until {new Date(c.ends_at).toLocaleDateString()} · verified: {c.verifiedCount??'not enough to report'}</p><Button asChild variant="outline"><Link to={'/challenges/'+encodeURIComponent(c.id)}>Explore campaign missions</Link></Button></Card>)}</div>
     :<EmptyState emoji="🌿" title="No active campaigns">Seasonal campaigns appear here when they start. Until then, choose a mission from the library.</EmptyState>}
   </section>
  </>}
  <p role="status" className="text-sm">{notice}</p>
  <Button asChild><Link to="/missions">Mission library</Link></Button>
 </Page>;
}
