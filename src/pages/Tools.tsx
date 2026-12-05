import {useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {EmptyState} from '../components/kit/Page';
import {ModuleCatalogCard} from '../components/catalog/ModuleCatalogCard';
import {catalogFilter,hardwareCatalog,searchCatalog,softwareCatalog,type CatalogFilter} from '../lib/playground/module-catalog.mjs';

const filters:readonly {id:CatalogFilter;label:string}[]=[{id:'all',label:'All tools'},{id:'workspace',label:'Open workspaces'},{id:'planned',label:'Planned'}];
export default function ToolsSection() {
  const [params,setParams]=useSearchParams();
  const filter=catalogFilter(params.get('tools'));
  const [query,setQuery]=useState('');
  const software=searchCatalog(softwareCatalog,query,filter);
  const hardware=searchCatalog(hardwareCatalog,query,filter);
  function choose(next:CatalogFilter){
    setParams(previous=>{const updated=new URLSearchParams(previous);if(next==='all')updated.delete('tools');else updated.set('tools',next);return updated;},{replace:true,preventScrollReset:true});
  }
  return <section id="tools" aria-labelledby="tools-title" className="scroll-mt-24 space-y-4 rounded-[2rem] border bg-card/60 p-4 sm:p-7">
    <header><h2 id="tools-title" className="text-2xl font-semibold">Creator tools</h2><p className="text-sm text-muted-foreground">Open an existing workspace or explore planned integrations. A workspace link does not guarantee account storage, hardware access or decentralized functionality.</p></header>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter creator tools">{filters.map(item=><Button key={item.id} type="button" variant={filter===item.id?'default':'outline'} aria-pressed={filter===item.id} className="min-h-11" onClick={()=>choose(item.id)}>{item.label}</Button>)}</div>
    <div className="flex flex-wrap gap-2"><Input aria-label="Search creator tools" placeholder="Search creator tools…" className="h-11 min-w-0 flex-1 max-w-md" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<Button type="button" variant="outline" className="min-h-11" onClick={()=>setQuery('')}>Clear search</Button>}</div>
    <p role="status" className="text-sm text-muted-foreground">{software.length+hardware.length} results</p>
    {software.length+hardware.length===0?<EmptyState emoji="🔎" title="No matching tools"><Button variant="link" onClick={()=>{setQuery('');choose('all')}}>Reset filters</Button></EmptyState>:<>
      {software.length>0&&<section aria-labelledby="software-tools"><h3 id="software-tools" className="mb-3 text-lg font-semibold">Software tools</h3><ul className="grid gap-3 sm:grid-cols-2">{software.map(entry=><ModuleCatalogCard key={entry.id} entry={entry}/>)}</ul></section>}
      {hardware.length>0&&<section aria-labelledby="hardware-tools"><h3 id="hardware-tools" className="mb-3 text-lg font-semibold">Hardware concepts — not connected</h3><ul className="grid gap-3 sm:grid-cols-2">{hardware.map(entry=><ModuleCatalogCard key={entry.id} entry={entry}/>)}</ul></section>}
    </>}
  </section>;
}
