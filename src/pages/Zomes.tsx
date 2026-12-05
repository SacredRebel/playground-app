import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {Search} from 'lucide-react';
import {Page,EmptyState} from '../components/kit/Page';
import {ModuleCatalogCard} from '../components/catalog/ModuleCatalogCard';
import {searchCatalog,zomeCatalog} from '../lib/playground/module-catalog.mjs';

export default function Zomes() {
  const [query,setQuery]=useState('');
  const results=searchCatalog(zomeCatalog,query);
  return <Page emoji="🧩" eyebrow="Modular app roadmap" title="Zomes" purpose="Explore planned Holochain modules and related Playground tools. No zome installations, membership or decentralized execution are available from this catalog.">
    <section aria-labelledby="zome-directory" className="space-y-3">
      <h2 id="zome-directory" className="text-xl font-semibold">Module directory</h2>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} aria-hidden/>
          <Input aria-label="Search zomes and apps" placeholder="Search modules…" value={query} onChange={e=>setQuery(e.target.value)} className="h-11 pl-10"/>
        </div>
        {query && <Button type="button" variant="outline" className="min-h-11" onClick={()=>setQuery('')}>Clear search</Button>}
      </div>
      <p role="status" className="text-sm text-muted-foreground">{results.length} of {zomeCatalog.length} planned modules</p>
      {results.length===0?<EmptyState emoji="🔎" title="No zome matches">Try another word or clear the search.</EmptyState>:<ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{results.map(entry=><ModuleCatalogCard key={entry.id} entry={entry}/>)}</ul>}
    </section>
    <section className="space-y-3 rounded-3xl border bg-card p-5">
      <h2 className="text-lg font-semibold">Build with Playground today</h2>
      <p className="text-muted-foreground">Use existing workspaces separately from the future module installation and publishing system. This directory does not grant any permissions or create an account.</p>
      <Button asChild className="min-h-11"><Link to="/create#tools">Browse creator tools</Link></Button>
    </section>
  </Page>;
}
