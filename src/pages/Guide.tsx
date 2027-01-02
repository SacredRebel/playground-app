// Home › Personal guide: the five intentions at a glance and the grounded guide.
import {Link} from 'react-router-dom';
import {PersonalGuide} from '../components/guide/PersonalGuide';
import {Page} from '../components/kit/Page';
import {Fold} from '../components/kit/Section';
import {Glyph} from '../components/theme/Glyph';
import {intentions} from '../lib/playground/intentions';

const ring='focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]';

export function IntentionStrip(){
 return <nav aria-label="Five intentions" className="grid grid-cols-2 gap-3 sm:grid-cols-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
  {intentions.map(i=><Link key={i.id} to={i.to} className={'group flex min-h-11 flex-col justify-between gap-1 rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_22%,transparent)] bg-card p-4 transition hover:border-[color-mix(in_srgb,var(--pg-accent)_60%,transparent)] '+ring}>
   <span aria-hidden className="text-xl"><Glyph e={i.emoji}/></span>
   <span><span className="block text-xs uppercase tracking-[.2em] text-[var(--pg-accent)]">{i.label}</span><span className="block text-sm">{i.next}</span></span>
  </Link>)}
 </nav>;
}

export default function Guide(){
 return <Page eyebrow="Home · Personal guide" emoji="🧭" title="Your personal guide" purpose="Ask about Playground, Lemuria Worlds, the Black Mountain vision or a learning pathway. Every answer shows what it rests on.">
  {/* A clean question page: ask, or tap a suggested question; the answer appears in place with what it rests on. */}
  <div className="mx-auto w-full max-w-3xl"><PersonalGuide/></div>
  <Fold emoji="🧭" title="Other ways in" summary="The five intentions, and turning an idea into a private project.">
   <IntentionStrip/>
   <section className="space-y-2"><h2 className="font-semibold">Turn an idea into a private project</h2><p className="max-w-3xl text-sm text-muted-foreground">Open Projects, create or reopen your project, then use the built-in guide in Add a task to draft and review practical steps. Your goal stays in memory until you explicitly save a task.</p><Link className={'inline-flex min-h-11 items-center rounded-full border px-4 '+ring} to="/projects">Plan a private project</Link></section>
  </Fold>
 </Page>;
}
