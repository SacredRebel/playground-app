import {useState} from "react";
import {pilotGraph,exportPilotJson} from "@/lib/playground/spatial-read";
export function SpatialPilotPanel(){
 const [expanded,setExpanded]=useState(false);
 const graph=pilotGraph();
 const [message,setMessage]=useState("");
 function save(){
  const url=URL.createObjectURL(new Blob([exportPilotJson()],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="bmr-spatial-pilot.v1.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage("Concept JSON export requested.");
 }
 return <section className="mt-6 rounded-xl border border-[#c9b690] bg-white p-5" aria-labelledby="spatial-pilot-title">
 <h2 id="spatial-pilot-title" className="text-xl font-bold">Spatial Web interoperability pilot</h2>
 <p className="mt-2 text-sm">Local concept dataset · no external provider connected. One habitat program, one proposed phase and three mission references. No coordinates, private data or token authority.</p>
 <div className="mt-3 flex flex-wrap gap-3"><button type="button" aria-expanded={expanded} aria-controls="spatial-pilot-entities" onClick={()=>setExpanded(x=>!x)} className="min-h-12 rounded-lg border border-emerald-800 px-4">{expanded?"Hide":"Explore"} pilot entities</button><button type="button" onClick={save} className="min-h-12 rounded-lg bg-emerald-900 px-4 text-white">Export concept JSON</button></div>
 {expanded&&<ul id="spatial-pilot-entities" className="mt-3 space-y-2 text-sm">{graph.entities.map(e=><li key={e.id}><strong>{e.name}</strong> · {e.type}</li>)}</ul>}
 <p role="status" className="mt-2 text-sm">{message}</p>
 </section>
}
