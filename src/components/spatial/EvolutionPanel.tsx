import {Link} from 'react-router-dom';
import {Glyph} from '../theme/Glyph';
import {Card} from '../kit/Section';
import type {VerifiedProgress} from '../../hooks/useVerifiedProgress';
import {nextRank,rankFraction,thresholds,cosmetics} from '../../lib/playground/ranks';
import {evolutionPaths,pathSkills} from '../../lib/playground/evolution';

export function EvolutionPaths({data}:{data:VerifiedProgress|null}){
 return <Card className="space-y-2 max-sm:border-0 max-sm:bg-none max-sm:!bg-transparent max-sm:p-0 max-sm:!shadow-none" aria-label="Your evolution paths">
  <h2 className="text-lg font-semibold max-sm:sr-only">Choose your evolution path</h2>
  <p className="text-sm text-muted-foreground">Choose any path, at your own pace. These are options, not a score of your worth.</p>
  <ul className="divide-y">{evolutionPaths.map(path=>{
   const skills=pathSkills(path,data);
   return <li key={path.id} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
    <div className="min-w-0 max-w-3xl">
     <h3 className="font-medium"><span aria-hidden="true" className="text-primary"><Glyph e={path.emoji}/></span> {path.label}</h3>
     <p className="text-sm text-muted-foreground">{path.description}</p>
     {skills.length>0&&<ul className="text-xs" aria-label="Distinct verified missions by category">{skills.map(s=><li key={s.category}><span className="capitalize">{s.category}</span>: {s.count} verified</li>)}</ul>}
    </div>
    <Link className="inline-flex min-h-11 shrink-0 items-center text-sm underline" to={path.to}>{path.action}</Link>
   </li>;
  })}</ul>
 </Card>;
}

// The short summary other pages show; the paths and the full record live on Earned.
export function EvolutionPanel({data}:{data:VerifiedProgress|null}){
 const next=data?nextRank(data.verifiedXp):null;
 return <Card className="space-y-2">
  <h2 className="text-lg font-semibold">Independently verified contributions</h2>
  <p className="text-xs text-muted-foreground">Only the existing independent mission review ledger counts here. No cash value or token conversion.</p>
  {data?<><p className="text-xl font-semibold">{data.rank} · {data.verifiedXp.toLocaleString()} verified XP</p>
   <p>{data.completedCount} verified missions · {data.badges.length} badges</p>
   {next?<><progress className="w-full" aria-label="Progress from current contribution rank to next rank" max={1} value={rankFraction(data.verifiedXp)}/><p className="text-sm">{next.xp-data.verifiedXp} XP until {next.rank}</p></>:<p>All contribution rank milestones reached.</p>}
   <p className="text-sm">Contribution milestone: {cosmetics[thresholds.filter(t=>t.xp<=data.verifiedXp).length-1]}</p>
   <p className="text-sm text-muted-foreground">Streak: {data.streak} days · {data.distinctDays} active days</p></>:<p className="text-sm" role="status">No verified account progress loaded. Sign in or reopen this page to refresh.</p>}
  <Link className="inline-flex min-h-11 items-center underline" to="/progress">View skills and achievements</Link>
 </Card>;
}
