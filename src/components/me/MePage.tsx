import type {ReactNode} from 'react';
import {Link,NavLink} from 'react-router-dom';
import {PageHeader} from '../PageHeader';

// The Me section: one frame, four tabs. The old routes stay and land on their tab.
const tabs=[
 {to:'/avatar',label:'Character',emoji:'👤'},
 {to:'/higher-self/practice',label:'Higher Self',emoji:'✨'},
 {to:'/progress',label:'Evolution',emoji:'🌱'},
 {to:'/account',label:'Profile & ID',emoji:'🪪'},
];
const more='inline-flex min-h-11 items-center underline';

export function MePage({children,width='max-w-3xl'}:{children:ReactNode;width?:string}){
 return <main className="min-h-screen bg-background"><PageHeader/><section className={'pg-me mx-auto space-y-5 px-3 pb-28 pt-24 sm:px-4 '+width}>
  <nav aria-label="Me sections" className="grid grid-cols-4 gap-1 rounded-3xl border bg-card p-1">
   {tabs.map(t=><NavLink key={t.to} to={t.to} end className={({isActive})=>'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-center text-xs font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:gap-2 sm:text-sm '+(isActive?'bg-primary text-primary-foreground shadow-[0_0_18px_-4px_var(--pg-accent)]':'text-muted-foreground hover:bg-accent hover:text-foreground')}><span aria-hidden className="text-lg">{t.emoji}</span><span>{t.label}</span></NavLink>)}
  </nav>
  {children}
  <p className="flex flex-wrap gap-x-5 text-sm"><Link className={more} to="/my-missions">My missions</Link><Link className={more} to="/connect">Connect</Link></p>
 </section></main>
}
