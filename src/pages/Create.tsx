import { Link } from 'react-router-dom';
import { Badge } from '../components/ui/badge';
import { Page } from '../components/kit/Page';
import { Glyph } from '../components/theme/Glyph';
import ToolsSection from './Tools';

// v1 honesty pass: nothing on this page had a working handler, and the
// "connected" states were fake. Everything is now clearly labeled as
// planned. Real integrations arrive with the v2 backend.
const makers = [
  { to: '/world-builder', emoji: '🏗️', name: 'World Builder', desc: 'Lay out a community world' },
  { to: '/asset-studio', emoji: '🎨', name: 'Asset studio', desc: 'Plan its people and buildings' },
  { to: '/projects', emoji: '📋', name: 'Projects', desc: 'Your projects and boards' },
  { to: '/zomes', emoji: '🧩', name: 'Zomes', desc: 'Holochain modules' },
];
// One 'Planned' list instead of nine disabled buttons.
const planned = [
  ...['Facebook', 'Instagram', 'Twitter', 'LinkedIn', 'TikTok'].map(name => ({ icon: '🔗', name, desc: 'Social posting' })),
  { icon: '✳️', name: 'Oomph', desc: 'AI-powered content tools' },
  { icon: '📝', name: 'AI Writing Assistant', desc: 'Generate engaging content with AI' },
  { icon: '🎨', name: 'Design Studio', desc: 'Create visual content and graphics' },
  { icon: '📊', name: 'Analytics Dashboard', desc: 'Track performance across platforms' },
];

export default function Create() {
  return (
    <Page emoji="🛠️" eyebrow="Studio" title="Tools" purpose="What you can make today, and the tools and integrations that are planned. Nothing planned is connected yet.">
      <ul className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]">
        {makers.map(m => (
          <li key={m.to}><Link to={m.to} className="flex min-h-11 h-full items-center gap-3 rounded-3xl border bg-card p-4 transition hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            <span className="text-2xl" aria-hidden><Glyph e={m.emoji}/></span>
            <span><span className="block font-semibold">{m.name}</span><span className="block text-sm text-muted-foreground">{m.desc}</span></span>
          </Link></li>
        ))}
      </ul>

      <section className="space-y-3 rounded-3xl border bg-card p-5" aria-labelledby="planned-title">
        <h2 id="planned-title" className="flex items-center gap-2 text-lg font-semibold">Planned integrations <Badge variant="secondary">Planned</Badge></h2>
        <p className="text-sm text-muted-foreground">These arrive with the v2 backend. Nothing here is connected yet.</p>
        <ul className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
          {planned.map(p => (
            <li key={p.name} className="flex items-center gap-3 rounded-2xl border p-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary" aria-hidden><Glyph e={p.icon}/></span>
              <span className="min-w-0"><span className="block font-medium">{p.name}</span><span className="block text-xs text-muted-foreground">{p.desc}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <ToolsSection />
    </Page>
  );
}
