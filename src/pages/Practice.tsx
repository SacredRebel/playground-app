import {Link} from 'react-router-dom';
import {MePage} from '../components/me/MePage';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {paths} from '../lib/playground/higher-self';

// Me · Higher Self. shortcut: goals and practice are labelled "Coming" until the B-06 backend is on main; wire its hooks here.
const coming=[
 {emoji:'🎯',title:'Goals',text:'Name who you are becoming, set a few goals and see them grow.'},
 {emoji:'🕯️',title:'Daily practice',text:'Small daily actions you choose, ticked off in your own rhythm. Missing a day takes nothing away.'},
];
export default function Practice(){
 const {value}=useHigherSelf();
 const path=paths.find(p=>p.id===value.path);
 return <MePage>
  <header><h1 className="text-3xl font-bold">Goals and practice</h1><p className="text-muted-foreground">The inner side of your character. Private to you.</p></header>
  <section className="space-y-2 rounded-3xl border bg-card p-4">
   <h2 className="text-xl font-semibold">✨ {value.name||'Your Higher Self'}</h2>
   {path&&<p>{path.label} — <span className="text-muted-foreground">{path.description}</span></p>}
   <Link className="inline-flex min-h-11 items-center underline" to="/avatar">Change your name, look or path</Link>
  </section>
  {coming.map(c=><section key={c.title} className="space-y-2 rounded-3xl border border-dashed bg-card p-4">
   <h2 className="text-xl font-semibold"><span aria-hidden>{c.emoji}</span> {c.title} <span className="ml-2 rounded-full border border-[var(--pg-accent)] px-3 py-0.5 align-middle font-sans text-xs">Coming</span></h2>
   <p className="text-muted-foreground">{c.text}</p>
  </section>)}
  <section className="space-y-2 rounded-3xl border bg-card p-4">
   <h2 className="text-xl font-semibold">🌱 Practise now</h2>
   <p>A mission is practice you can already do, and verified work grows your evolution.</p>
   <Link className="inline-flex min-h-11 items-center rounded-full border px-4" to="/missions">Choose a mission</Link>
  </section>
 </MePage>
}
