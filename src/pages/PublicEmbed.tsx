import {useEffect,useState} from 'react';
import Globe3D from '../components/Globe3D';
import {adapter,isPreview,type MissionSummary} from '../lib/playground/adapter';
export default function PublicEmbed({kind}:{kind:'globe'|'missions'}){
const [items,setItems]=useState<MissionSummary[]>([]),[error,setError]=useState(false);
useEffect(()=>{let active=true;if(kind==='missions')adapter.listMissions({limit:6}).then(p=>{if(active)setItems(p.items)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[kind]);
return <main className="min-h-screen bg-background p-4"><p className="text-sm mb-3">{isPreview?'Draft preview — no active missions or verified activity':'Playground public preview — check listing provenance'}</p>{kind==='globe'?<div className="relative h-[70vh]"><Globe3D onSelect={()=>{}}/></div>:error?<p>Catalog unavailable.</p>:<div className="grid sm:grid-cols-2 gap-3">{items.map(m=><a target="_blank" rel="noopener noreferrer" href={'/missions/'+m.id} className="border rounded p-3" key={m.id}><h2 className="font-semibold">{m.title}</h2><p>{m.status} · {m.expectedMinutes} min</p></a>)}</div>}<a href={kind==='globe'?'/':'/missions'} target="_blank" rel="noopener noreferrer" className="underline block mt-3">Open Playground</a></main>
}
