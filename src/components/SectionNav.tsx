import {NavLink} from 'react-router-dom';
import {personalLinks} from '../lib/playground/navigation';
export function SectionNav(_:{kind:'me'}){
 return <nav aria-label="Me sections" className="flex flex-wrap gap-1 rounded-xl border bg-card p-1">{personalLinks.map(i=><NavLink key={i.path} to={i.path} end className={({isActive})=>'inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring '+(isActive?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-accent hover:text-foreground')}>{i.label}</NavLink>)}</nav>
}