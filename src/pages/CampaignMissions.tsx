import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {Page,EmptyState} from '../components/kit/Page';
import {Button} from '../components/ui/button';
import {backend} from '../lib/playground/client';
import type {MissionSummary} from '../lib/playground/adapter';
import {CARD,CHIP} from './Missions';

export default function CampaignMissions({team=false}:{team?:boolean}){
 const {id}=useParams();const [items,setItems]=useState<MissionSummary[]>([]),[note,setNote]=useState(''),[loading,setLoading]=useState(!!(backend&&id));
 useEffect(()=>{let active=true;if(backend&&id)backend.rpc(team?'team_catalog':'campaign_catalog',team?{p_team:id}:{p_campaign:id}).then(({data,error})=>{if(active){setItems(data||[]);setNote(error?.message||'');setLoading(false)}});return()=>{active=false}},[id,team]);
 const back=<Link to="/challenges">Back to challenges</Link>;
 return <Page emoji="🏆" eyebrow="Missions · together · Teams & seasons" title={team?'Team missions':'Campaign missions'} purpose="Choose an approved mission.">
  {loading?<p role="status">Loading missions…</p>:note?<p role="alert">{note}</p>:!items.length?null:
   <div className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-3">{items.map(m=><Link key={m.id+':'+m.version} className={CARD} to={'/missions/'+m.id+'?version='+m.version}>
    <h2 className="text-lg font-semibold">{m.title}</h2>
    <p className="flex flex-wrap gap-1.5"><span className={CHIP}>{m.xp} XP</span><span className={CHIP}>{team?'Team mission':'Campaign mission'}</span></p>
   </Link>)}</div>}
  {!loading&&!note&&!items.length?<EmptyState emoji="🌿" title="No published missions available."><p>Pick another team or season.</p><Button asChild className="mt-3">{back}</Button></EmptyState>
   :<Button asChild variant="outline">{back}</Button>}
 </Page>;
}
