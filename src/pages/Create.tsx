import { Link, useLocation } from 'react-router-dom';
import { Planned } from '../components/kit/Planned';
import { Badge } from '../components/ui/badge';
import { Page } from '../components/kit/Page';
import { Glyph } from '../components/theme/Glyph';
import { softwareTools, hardwareTools } from './Tools';
import { lazy, useState } from 'react';
import {MovedHere} from '../components/kit/Moved';
const Zomes = lazy(() => import('./Zomes'));
import { InPlace } from '../components/kit/InPlace';
import { PhoneFold } from '../components/kit/PhoneFold';

// v1 honesty pass: nothing on this page had a working handler, and the
// "connected" states were fake. Everything is now clearly labeled as
// planned. Real integrations arrive with the v2 backend.
const makers = [
  { to: '/world-builder', emoji: '🏗️', name: 'World Builder', desc: 'Lay out a community world' },
  { to: '/asset-studio', emoji: '🎨', name: 'Asset studio', desc: 'Plan its people and buildings' },
  { to: '/projects', emoji: '📋', name: 'Projects', desc: 'Your projects and boards' },
  { to: '/zomes', emoji: '🧩', name: 'Zomes', desc: 'Holochain modules' },
];
const socialPlatforms = ['Facebook', 'Instagram', 'Twitter', 'LinkedIn', 'TikTok'];
const studioTools = [
  { icon: '📝', name: 'AI Writing Assistant', desc: 'Generate engaging content with AI' },
  { icon: '🎨', name: 'Design Studio', desc: 'Create visual content and graphics' },
  { icon: '📊', name: 'Analytics Dashboard', desc: 'Track performance across platforms' },
];

type PlannedItem = {key: string; icon: string; name: string; desc: string; note: string};
const V2 = 'Integrations arrive with the v2 backend.';
const groups: {title: string; items: PlannedItem[]}[] = [
  {title: 'Social Media Platforms', items: [...socialPlatforms.map(n => ({key: n, icon: n[0], name: n, desc: n + ' integration.', note: V2})),
    {key: 'oomph', icon: 'O', name: 'Oomph Integration', desc: 'Connect to Oomph. Enhance your content creation with AI-powered tools', note: V2}]},
  {title: 'Content Creation Studio', items: studioTools.map(t => ({key: t.name, icon: t.icon, name: t.name, desc: t.desc, note: 'These arrive with the v2 backend.'}))},
  {title: 'Software Tools', items: softwareTools.map(t => ({key: t.name, icon: t.icon, name: t.name, desc: t.description, note: 'Coming soon. Tool launches are wired up in a later pass.'}))},
  {title: 'Hardware Tools', items: hardwareTools.map(t => ({key: t.name, icon: t.icon, name: t.name, desc: t.description, note: 'Coming soon. Tool launches are wired up in a later pass.'}))},
];
const tile = 'flex min-h-[84px] w-full flex-col items-center justify-center gap-1 rounded-2xl border p-2 text-center outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] ';

// Tools: one page of tiles in two groups. Ready: the studio tools that work today. Planned: everything that is not
// connected yet; a planned tile opens its own words in place, under its group (no dead buttons, nothing hidden away).
export default function Create() {
  const [open, setOpen] = useState<string | null>(null);
  const { hash } = useLocation();
  const planned = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <Page emoji="🛠️" eyebrow="Studio · Create & Connect · Make and link" title="Tools" purpose="Build worlds and plans here. Social and content integrations are planned for the v2 backend; nothing here is connected yet.">
      <section aria-labelledby="ready" className="space-y-2">
        <h2 id="ready" className="flex items-center gap-2 text-lg font-semibold">Ready <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums">{makers.length}</span></h2>
        <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
          {makers.map(m => (
            <li key={m.to}><Link to={m.to} className="flex h-full min-h-24 flex-col gap-1 rounded-3xl border bg-card p-3 outline-none transition-colors duration-150 sm:p-4 hover:border-[color-mix(in_srgb,var(--pg-accent)_55%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]">
              <span className="text-2xl text-[var(--pg-accent)]" aria-hidden><Glyph e={m.emoji}/></span>
              <span className="font-semibold">{m.name}</span><span className="text-xs text-muted-foreground">{m.desc}</span>
            </Link></li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">These also have their own tabs in the Studio row above.</p>
      </section>

      <section id="planned" aria-labelledby="planned-title" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center gap-2"><h2 id="planned-title" className="text-lg font-semibold">Planned</h2><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums">{planned}</span><Badge variant="secondary">Planned</Badge></div>
        <p className="text-sm text-muted-foreground">Social platforms, Oomph, the content studio and the creator tools. None of them are connected yet. Tap one to read about it.</p>
        <span id="tools" className="block scroll-mt-24"/>
        <PhoneFold emoji="🗓️" title={"All " + planned + " planned tools"} summary="Social media, content, software and hardware." open={hash === '#tools' || hash === '#planned'}>
        {groups.map(g => {
          const chosen = g.items.find(i => i.key === open);
          return <div key={g.title} className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">{g.title}</h3>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {g.items.map(i => <li key={i.key}><button type="button" aria-expanded={open === i.key} onClick={() => setOpen(o => o === i.key ? null : i.key)} className={tile + (open === i.key ? 'border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_10%,transparent)]' : 'border-dashed hover:border-[color-mix(in_srgb,var(--pg-accent)_55%,transparent)]')}>
                <span aria-hidden className="text-xl text-[var(--pg-accent)]">{i.icon.length === 1 && /[A-Z]/.test(i.icon) ? <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">{i.icon}</span> : <Glyph e={i.icon}/>}</span>
                <span className="text-xs font-medium leading-tight">{i.name}</span>
              </button></li>)}
            </ul>
            {chosen && <InPlace label={chosen.name} onClose={() => setOpen(null)} className="pg-in-place relative space-y-2 rounded-3xl border bg-card p-5">
              <h4 className="pr-12 font-semibold">{chosen.name}</h4>
              <p className="text-sm text-muted-foreground">{chosen.desc}</p>
              <Planned reason="Arrives with the v2 backend">Coming soon</Planned>
              <p className="text-xs text-muted-foreground">{chosen.note}</p>
            </InPlace>}
          </div>;
        })}
        </PhoneFold>
      </section>
      <MovedHere id="zomes" title="Holochain modules" emoji="🧩" detail="Small add-ons for one community, built on Holochain"><Zomes/></MovedHere>
    </Page>
  );
}
