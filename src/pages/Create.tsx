import { Link, useLocation } from 'react-router-dom';
import { Fold } from '../components/kit/Section';
import { Planned } from '../components/kit/Planned';
import { Badge } from '../components/ui/badge';
import { Page } from '../components/kit/Page';
import { Glyph } from '../components/theme/Glyph';
import ToolsSection, { toolCount } from './Tools';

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

export default function Create() {
  const {hash} = useLocation();
  return (
    <Page emoji="🛠️" eyebrow="Studio · Create & Connect · Make and link" title="Tools" purpose="Build worlds and plans here. Social and content integrations are planned for the v2 backend; nothing here is connected yet.">
      {/* The one thing here: the four studio tools that work today. Everything still planned is folded below. */}
      <section aria-labelledby="also-studio" className="space-y-3">
      <h2 id="also-studio" className="text-lg font-semibold">Also in Studio</h2>
      <p className="max-w-3xl text-sm text-muted-foreground">These also have their own tabs in the Studio row above.</p>
      <ul className="grid gap-x-6 rounded-3xl border bg-card px-4 py-2 md:grid-cols-2">
        {makers.map(m => (
          <li key={m.to}><Link to={m.to} className="flex min-h-11 items-center gap-3 rounded-2xl px-2 py-1 transition hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            <span className="text-xl text-[var(--pg-accent)]" aria-hidden><Glyph e={m.emoji}/></span>
            <span className="min-w-0"><span className="block font-medium">{m.name}</span><span className="block text-xs text-muted-foreground">{m.desc}</span></span>
          </Link></li>
        ))}
      </ul>
      </section>

      <Fold id="planned" emoji="🗓️" title="Planned" summary="Social platforms, Oomph, the content studio and the creator tools. None of them are connected yet." count={socialPlatforms.length + 1 + studioTools.length + toolCount} open={hash === '#tools' || hash === '#planned'}>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-3xl border bg-card p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">Social Media Platforms <Badge variant="secondary">Planned</Badge></h2>
          <ul className="space-y-2">
            {socialPlatforms.map(name => (
              <li key={name} className="flex items-center justify-between gap-3 rounded-2xl border p-3">
                <span className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary" aria-hidden>{name[0]}</span><span className="font-medium">{name}</span></span>
                <Planned reason="Integrations arrive with the v2 backend">Coming soon</Planned>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Integrations arrive with the v2 backend.</p>
        </section>
        <section className="space-y-3 rounded-3xl border bg-card p-5 text-center">
          <h2 className="text-lg font-semibold">Oomph Integration</h2>
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground" aria-hidden>O</div>
          <h3 className="text-xl font-semibold">Connect to Oomph</h3>
          <p className="text-muted-foreground">Enhance your content creation with AI-powered tools</p>
          <div><Planned reason="Integrations arrive with the v2 backend">Coming soon</Planned></div>
          <p className="text-xs text-muted-foreground">Integrations arrive with the v2 backend.</p>
        </section>
      </div>

      <section className="space-y-3 rounded-3xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Content Creation Studio</h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {studioTools.map(tool => (
            <li key={tool.name} className="rounded-2xl border p-5 text-center">
              <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-xl" aria-hidden><Glyph e={tool.icon}/></span>
              <h3 className="font-semibold">{tool.name}</h3>
              <p className="mb-3 text-sm text-muted-foreground">{tool.desc}</p>
              <Planned reason="Arrives with the v2 backend">Coming soon</Planned>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">These arrive with the v2 backend.</p>
      </section>

      <ToolsSection />
      </Fold>
    </Page>
  );
}
