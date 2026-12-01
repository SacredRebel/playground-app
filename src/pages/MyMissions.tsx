import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {PageHeader} from '../components/PageHeader';
import {Button} from '../components/ui/button';
import {adapter,isPreview} from '../lib/playground/adapter';
import {submitPrivateText} from '../lib/playground/contribution';
import type {MissionInstance} from '../../docs/missions/adapter-contract.v1';
export default function MyMissions(){
 const [items,setItems]=useState<MissionInstance[]>([]),[note,setNote]=useState(''),[selected,setSelected]=useState<MissionInstance|null>(null),[evidence,setEvidence]=useState(''),[busy,setBusy]=useState(false);
 async function load(){try{const p=await adapter.getMyMissions();setItems(p.items);setNote('')}catch(e){setNote(e.message||'Sign in or try again.')}}
 useEffect(()=>{if(!isPreview)void load()},[]);
 return <main><PageHeader/><section className="max-w-3xl mx-auto px-4 pt-24 pb-24 space-y-4"><h1 className="text-3xl font-bold">My missions</h1>{isPreview?<p>Preview — no account progress or active missions are available.</p>:<><Link className="underline" to="/account">Manage account</Link><p role="status">{note}</p>{items.map(i=><article className="border rounded p-4 space-y-2" key={i.instanceId}><Link className="underline" to={'/missions/'+i.mission.id}>{i.mission.id}</Link><p>{i.state} · revision {i.revision}</p>{['accepted','needs_changes'].includes(i.state)&&<Button onClick={()=>{setSelected(i);setEvidence('')}}>Submit private text evidence</Button>}</article>)}{selected&&<form className="border rounded p-4 space-y-3" onSubmit={async e=>{e.preventDefault();setBusy(true);try{await submitPrivateText(selected.instanceId,selected.revision,evidence);setSelected(null);setEvidence('');await load()}catch(e){setNote(e.message||'Submission failed')}finally{setBusy(false)}}}><label htmlFor="proof">Evidence for {selected.mission.id}</label><p className="text-sm">Do not include precise addresses, credentials, names or sensitive information. Text evidence is private and reviewed by an authorized steward.</p><textarea id="proof" className="w-full border rounded bg-background p-2" rows={6} required minLength={20} maxLength={10000} value={evidence} onChange={e=>setEvidence(e.target.value)}/><Button disabled={busy}>Submit for review</Button><Button variant="outline" type="button" onClick={()=>setSelected(null)}>Cancel</Button></form>}</>}<Link className="underline block" to="/missions">Browse missions</Link></section></main>
}
