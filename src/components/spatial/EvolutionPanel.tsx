import {Link} from 'react-router-dom';
import {Glyph} from '../theme/Glyph';
import type {VerifiedProgress} from '../../hooks/useVerifiedProgress';
import {nextRank,rankFraction,thresholds,cosmetics} from '../../lib/playground/ranks';
import {evolutionPaths,pathSkills} from '../../lib/playground/evolution';

export function EvolutionPaths({data}:{data:VerifiedProgress|null}){
 return <section className="space-y-3" aria-label="Your evolution paths">
  <h2 className="text-lg font-semibold">Choose your evolution path</h2>
  <p className="text-sm text-muted-foreground">Choose any path, at your own pace. These are options, not a score of your worth.</p>
  <div className="grid gap-2 sm:grid-cols-2">{evolutionPaths.map(path=>{
   const skills=pathSkills(path,data);
   return <article key={path.id} className="rounded-xl border p-3 space-y-2">
    <h3 className="font-medium"><span aria-hidden="true" className="text-primary"><Glyph e={path.emoji}/></span> {path.label}</h3>
    <p className="text-sm text-muted-foreground">{path.description}</p>
    {skills.length>0&&<ul className="text-xs space-y-1" aria-label="Distinct verified missions by category">{skills.map(s=><li key={s.category}><span className="capitalize">{s.category}</span>: {s.count} verified</li>)}</ul>}
    <Link className="inline-flex min-h-11 items-center underline text-sm" to={path.to}>{path.action}</Link>
   </article>;
  })}</div>
 </section>;
}

export function EvolutionPanel({data}:{data:VerifiedProgress|null}){
 const next=data?nextRank(data.verifiedXp):null;
 return <section className="rounded-xl border p-4 space-y-4">
  <div className="space-y-2">
   <h2 className="font-semibold">Independently verified contributions</h2>
   <p className="text-xs text-muted-foreground">Only the existing independent mission review ledger counts here. No cash value or token conversion.</p>
   {data?<><p className="text-xl font-semibold">{data.rank} · {data.verifiedXp.toLocaleString()} verified XP</p>
    <p>{data.completedCount} verified missions · {data.badges.length} badges</p>
    {next?<><progress className="w-full" aria-label="Progress from current contribution rank to next rank" max={1} value={rankFraction(data.verifiedXp)}/><p className="text-sm">{next.xp-data.verifiedXp} XP until {next.rank}</p></>:<p>All contribution rank milestones reached.</p>}
    <p className="text-sm">Contribution milestone: {cosmetics[thresholds.filter(t=>t.xp<=data.verifiedXp).length-1]}</p></>:<p className="text-sm" role="status">No verified account progress loaded. Sign in or reopen this page to refresh.</p>}
   <Link className="inline-flex min-h-11 items-center underline" to="/progress">View skills and achievements</Link>
  </div>
  <div className="grid gap-2">
   <div className="rounded-xl border p-3"><h3 className="font-medium">Virtual gameplay</h3><p className="text-sm text-muted-foreground">World-specific practice and exploration. Completion is recorded by each world, not in the verified ledger.</p><Link className="inline-flex min-h-11 items-center underline text-sm" to="/worlds">Open worlds</Link></div>
   <div className="rounded-xl border p-3"><h3 className="font-medium">Private personal development</h3><p className="text-sm text-muted-foreground">Your goals and self-reported practice stay separate from verified contributions. Device storage is the default; account sync only where enabled and explicitly requested.</p><Link className="inline-flex min-h-11 items-center underline text-sm" to="/higher-self/practice">Open goals and practice</Link></div>
  </div>
  <EvolutionPaths data={data}/>
 </section>;
}
