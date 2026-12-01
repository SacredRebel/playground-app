import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {PageHeader} from '../components/PageHeader';
import {adapter,isPreview} from '../lib/playground/adapter';
import {thresholds} from '../lib/playground/ranks';
import type {Progress as ProgressData} from '../../docs/missions/adapter-contract.v1';
export default function Progress(){
const [data,setData]=useState<ProgressData|null>(null),[error,setError]=useState('');
useEffect(()=>{let active=true;if(!isPreview)adapter.getProgress().then(d=>{if(active)setData(d)}).catch(e=>{if(active)setError(e.message||'Progress unavailable')});return()=>{active=false}},[]);
return <main><PageHeader/><section className="max-w-2xl mx-auto px-4 pt-24 pb-24 space-y-5"><h1 className="text-3xl font-bold">Your contribution journey</h1><p>XP recognizes verified contribution. It has no cash value and cannot be automatically converted into LEMU.</p>{isPreview?<p className="border rounded p-4">Preview — no personal progress data available.</p>:error?<p role="alert">{error}</p>:!data?<p>Loading verified progress…</p>:<div className="border rounded p-4 space-y-3"><p className="text-3xl font-bold">{data.verifiedXp} XP</p><p>{data.rank} · {data.completedCount} verified · {data.activeCount} active</p><h2 className="font-semibold">Badges</h2>{data.badges.length?data.badges.map(b=><p key={b}>{b}</p>):<p>No verified badges yet.</p>}</div>}<h2 className="font-semibold">Rank milestones</h2>{thresholds.map(t=><div className="flex justify-between border-b py-2" key={t.rank}><span>{t.rank}</span><span>{t.xp.toLocaleString()} XP</span></div>)}<Link className="underline" to="/my-missions">My missions</Link></section></main>
}
