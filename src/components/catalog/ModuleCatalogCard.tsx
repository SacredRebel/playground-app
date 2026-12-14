import {Link} from 'react-router-dom';
import {Button} from '../ui/button';
import {Glyph} from '../theme/Glyph';
import {statusLabel,type CatalogEntry} from '../../lib/playground/module-catalog.mjs';

export function ModuleCatalogCard({entry,headingLevel=3}:{entry:CatalogEntry;headingLevel?:3|4}) {
  const Heading=headingLevel===4?'h4':'h3';
  return <li className="flex min-w-0 flex-col gap-3 rounded-3xl border bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-2xl" aria-hidden><Glyph e={entry.icon}/></span>
      <span className={'rounded-full px-2.5 py-1 text-xs '+(entry.state==='workspace'?'bg-primary/15 text-primary':'bg-muted text-muted-foreground')}>{statusLabel(entry.state)}</span>
    </div>
    <Heading className="text-lg font-semibold">{entry.name}</Heading>
    <p className="flex-1 text-sm text-muted-foreground">{entry.description}</p>
    {entry.links.length>0 && <div className="space-y-2">
      {entry.state==='planned' && <p className="text-xs font-medium text-muted-foreground">Related Playground tools — not a zome installation</p>}
      {entry.links.map(link=><Button key={link.to} asChild variant="outline" className="min-h-11 w-full whitespace-normal"><Link to={link.to}>{link.label}</Link></Button>)}
    </div>}
    {entry.links.length===0 && <p className="text-xs text-muted-foreground">No action available in this release.</p>}
  </li>;
}
