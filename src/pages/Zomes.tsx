import { Planned } from '../components/kit/Planned';
import { useState } from 'react';
import { Input } from '../components/ui/input';
import { Search } from 'lucide-react';
import { Page, EmptyState } from '../components/kit/Page';
import { Glyph } from '../components/theme/Glyph';

export default function Zomes() {
  const [searchQuery, setSearchQuery] = useState('');

  const zomes = [
    {
      id: 1,
      name: "Innovation Hub",
      description: "A space for breakthrough ideas and collaborative innovation",
      members: 156,
      type: "Public",
      icon: "💡"
    },
    {
      id: 2,
      name: "Creative Commons",
      description: "Where artists and creators come together to share and inspire",
      members: 289,
      type: "Public",
      icon: "🎨"
    },
    {
      id: 3,
      name: "Tech Nexus",
      description: "Advanced technology discussions and development",
      members: 423,
      type: "Private",
      icon: "⚡"
    },
    {
      id: 4,
      name: "Learning Circle",
      description: "Educational resources and skill-sharing community",
      members: 178,
      type: "Public",
      icon: "📚"
    },
    {
      id: 5,
      name: "Render Studio",
      description: "3D rendering and visualization community",
      members: 234,
      type: "Public",
      icon: "🎬"
    },
    {
      id: 6,
      name: "Mindforge Labs",
      description: "AI research and development collaborative space",
      members: 345,
      type: "Private",
      icon: "🧠"
    },
    {
      id: 7,
      name: "Oomph Creative",
      description: "High-energy creative projects and rapid prototyping",
      members: 189,
      type: "Public",
      icon: "🚀"
    },
    {
      id: 8,
      name: "Crypto Collective",
      description: "Blockchain technology and cryptocurrency discussions",
      members: 567,
      type: "Public",
      icon: "₿"
    },
    {
      id: 9,
      name: "Design Systems",
      description: "UI/UX design patterns and system architecture",
      members: 298,
      type: "Public",
      icon: "🎯"
    },
    {
      id: 10,
      name: "Data Science Hub",
      description: "Analytics, machine learning, and data visualization",
      members: 412,
      type: "Private",
      icon: "📊"
    }
  ];

  const filteredZomes = zomes.filter(zome => 
    zome.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    zome.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Page emoji="🧩" eyebrow="Holochain modules" title="Zomes" purpose="Discover and join specialized communities. They go live with the v2 backend.">
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} aria-hidden />
        <Input aria-label="Search zomes and apps" placeholder="Search zomes and apps..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-11 pl-10" />
      </div>

      {filteredZomes.length === 0 ? <EmptyState emoji="🔎" title="No zome matches">Try another word, or clear the search.</EmptyState> : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredZomes.map(zome => (
            <li key={zome.id} className="flex flex-col gap-2 rounded-3xl border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-3xl" aria-hidden><Glyph e={zome.icon}/></span>
                <span className={'rounded-full px-2.5 py-1 text-xs ' + (zome.type === 'Public' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground')}>{zome.type}</span>
              </div>
              <h2 className="text-lg font-semibold">{zome.name}</h2>
              <p className="flex-1 text-muted-foreground">{zome.description}</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">{zome.members} members</span>
                <Planned reason="Communities go live with the v2 backend">Coming soon</Planned>
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="space-y-3 rounded-3xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Create Your Own Zome</h2>
        <p className="text-muted-foreground">Start your own community space and bring together like-minded individuals.</p>
        <Planned reason="Communities go live with the v2 backend">Create Zome — Coming Soon</Planned>
        <p className="text-sm text-muted-foreground">Communities go live with the v2 backend.</p>
      </section>
    </Page>
  );
}
