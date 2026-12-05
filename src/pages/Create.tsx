import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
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
  { to: '/projects', emoji: '📋', name: 'Projects', desc: 'Legacy editor · storage unavailable' },
  { to: '/zomes', emoji: '🧩', name: 'Zomes', desc: 'Planned modules and related tools' },
];
const socialPlatforms = ['Facebook', 'Instagram', 'Twitter', 'LinkedIn', 'TikTok'];
const studioTools = [
  { icon: '📝', name: 'AI Writing Assistant', desc: 'Generate engaging content with AI' },
  { icon: '🎨', name: 'Design Studio', desc: 'Create visual content and graphics' },
  { icon: '📊', name: 'Analytics Dashboard', desc: 'Track performance across platforms' },
];

export default function Create() {
  return (
    <Page emoji="🔗" eyebrow="Make and link" title="Create & Connect" purpose="Open existing Playground workspaces. External social, content and Holochain integrations are planned, not connected.">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {makers.map(m => (
          <li key={m.to}><Link to={m.to} className="flex min-h-11 h-full items-center gap-3 rounded-3xl border bg-card p-4 transition hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            <span className="text-2xl" aria-hidden><Glyph e={m.emoji}/></span>
            <span><span className="block font-semibold">{m.name}</span><span className="block text-sm text-muted-foreground">{m.desc}</span></span>
          </Link></li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-3xl border bg-card p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">Social Media Platforms <Badge variant="secondary">Planned</Badge></h2>
          <ul className="space-y-2">
            {socialPlatforms.map(name => (
              <li key={name} className="flex items-center justify-between gap-3 rounded-2xl border p-3">
                <span className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary" aria-hidden>{name[0]}</span><span className="font-medium">{name}</span></span>
                <Button variant="outline" disabled title="Integrations arrive with the v2 backend">Coming Soon</Button>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-3 rounded-3xl border bg-card p-5 text-center">
          <h2 className="text-lg font-semibold">Oomph Integration</h2>
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground" aria-hidden>O</div>
          <h3 className="text-xl font-semibold">Connect to Oomph</h3>
          <p className="text-muted-foreground">Enhance your content creation with AI-powered tools</p>
          <Button size="lg" disabled title="Integrations arrive with the v2 backend">Coming Soon</Button>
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
              <Button variant="outline" disabled title="Arrives with the v2 backend">Coming Soon</Button>
            </li>
          ))}
        </ul>
      </section>

      <ToolsSection />
    </Page>
  );
}
