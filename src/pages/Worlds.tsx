import { Planned } from '../components/kit/Planned';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Search, ExternalLink } from 'lucide-react';
import { EmptyState } from '../components/kit/Page';
import { Glyph } from '../components/theme/Glyph';

// The worlds directory (Explore Worlds' cards), shown in Explore's Worlds kind.
export function WorldsDirectory() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showMore, setShowMore] = useState(false);

  const worlds = [
    {
      id: 1,
      name: "My Worlds",
      description: "Your personal collection of virtual spaces and creations",
      image: "🏠",
      ctaText: "Open the World Builder",
      action: "enter"
    },
    {
      id: 2,
      name: "Lemuria.life",
      description: "Ancient wisdom meets modern virtual reality",
      image: "🏛️",
      ctaText: "Visit Site",
      action: "external",
      url: "https://lemuria.life/"
    },
    {
      id: 11,
      name: "Lemuria Worlds",
      description: "Walk the Sanctuary and the seven Lemurian worlds in 3D",
      image: "🌺",
      ctaText: "Enter Worlds",
      action: "external",
      url: "https://worlds.lemuria.life/"
    },
    {
      id: 3,
      name: "Playground Maps",
      description: "Interactive playground environments for exploration",
      image: "🗺️",
      ctaText: "Enter Portal",
      action: "disabled"
    },
    {
      id: 4,
      name: "Lightbody Love",
      description: "Spiritual growth and consciousness expansion community",
      image: "✨",
      ctaText: "Follow",
      action: "external",
      url: "https://www.instagram.com/lightbody.love/"
    },
    {
      id: 5,
      name: "Sulphur Mountain Village",
      description: "Mountain retreat experience in virtual reality",
      image: "⛰️",
      ctaText: "Enter Portal",
      action: "external",
      url: "https://sulphurmountainroad.vercel.app"
    },
    {
      id: 6,
      name: "Edenverse",
      description: "A paradise of digital experiences and virtual gardens",
      image: "🌿",
      ctaText: "Explore",
      action: "external",
      url: "https://edenverse.buildglare.com/"
    },
    {
      id: 7,
      name: "Decentraland",
      description: "Virtual world owned by its users, built on blockchain",
      image: "🏙️",
      ctaText: "Enter World",
      action: "external",
      url: "https://decentraland.org/"
    },
    {
      id: 8,
      name: "Metaworld",
      description: "Meta's horizon virtual reality social platform",
      image: "🌐",
      ctaText: "Join Now",
      action: "external",
      url: "https://horizon.meta.com/"
    }
  ];

  const comingSoonWorlds = [
    { id: 101, name: "Coming Soon...", description: "New worlds are being created", image: "🚀" },
    { id: 102, name: "Coming Soon...", description: "New worlds are being created", image: "🛸" },
    { id: 103, name: "Coming Soon...", description: "New worlds are being created", image: "🌌" },
    { id: 104, name: "Coming Soon...", description: "New worlds are being created", image: "🎭" }
  ];

  // Worlds that open come first; the ones that do not open yet wait with the coming-soon worlds under Load More.
  const matches = worlds.filter(world => 
    world.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    world.description.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const ready = matches.filter(w => w.action !== 'disabled'), waiting = matches.filter(w => w.action === 'disabled');

  return (
    <section aria-labelledby="worlds-directory" className="space-y-4">
      <h2 id="worlds-directory" className="text-lg font-semibold sm:text-2xl">Virtual worlds</h2>
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} aria-hidden />
        <Input aria-label="Search worlds" placeholder="Search worlds..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-11 pl-10" />
      </div>

      {matches.length === 0 ? <EmptyState emoji="🔎" title="No world matches">Try another word, or clear the search.<div className="mt-3"><Button variant="outline" onClick={() => setSearchQuery('')}>Clear search</Button></div></EmptyState> : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-1 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {ready.map(world => (
            <li key={world.id} className="flex flex-col overflow-hidden rounded-3xl border bg-card">
              <div className="relative grid h-14 place-items-center bg-primary/10 text-3xl sm:h-24 sm:text-5xl" aria-hidden>
                <Glyph e={world.image}/>
                {world.action === "external" && <ExternalLink className="absolute right-3 top-3 text-primary opacity-70" size={16} />}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                <h3 className="text-base font-semibold leading-snug sm:text-lg">{world.name}</h3>
                <p className="flex-1 text-sm text-muted-foreground">{world.description}</p>
                {world.action === "external" && world.url
                  ? <Button asChild variant="outline" className="w-full"><a href={world.url} target="_blank" rel="noreferrer">{world.ctaText}</a></Button>
                  : world.action === "enter"
                    ? <Button asChild variant="outline" className="w-full"><Link to="/world-builder">{world.ctaText}</Link></Button>
                    : <Planned reason="This world does not open from here yet" className="w-full max-sm:flex-wrap max-sm:gap-x-2 max-sm:gap-y-0 max-sm:rounded-2xl max-sm:px-2">{world.ctaText}</Planned>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="text-center">
        <Button onClick={() => setShowMore(!showMore)} variant="outline" size="lg" aria-expanded={showMore}>{showMore ? 'Show Less' : 'Load More'}<span className="ml-1 text-muted-foreground">· {waiting.length + comingSoonWorlds.length} planned</span></Button>
      </div>

      {showMore && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-1 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {waiting.map(world => (
            <li key={world.id} className="overflow-hidden rounded-3xl border border-dashed bg-card/60">
              <div className="grid h-14 place-items-center bg-muted text-3xl sm:h-24 sm:text-5xl" aria-hidden><Glyph e={world.image}/></div>
              <div className="space-y-2 p-3 sm:p-4">
                <h3 className="text-base font-semibold leading-snug sm:text-lg">{world.name}</h3>
                <p className="text-sm text-muted-foreground">{world.description}</p>
                <Planned reason="This world does not open from here yet" className="w-full max-sm:flex-wrap max-sm:gap-x-2 max-sm:gap-y-0 max-sm:rounded-2xl max-sm:px-2">{world.ctaText}</Planned>
              </div>
            </li>
          ))}
          {comingSoonWorlds.map(world => (
            <li key={world.id} className="overflow-hidden rounded-3xl border border-dashed bg-card/60 opacity-70">
              <div className="grid h-14 place-items-center bg-muted text-3xl sm:h-24 sm:text-5xl" aria-hidden><Glyph e={world.image}/></div>
              <div className="space-y-2 p-3 sm:p-4">
                <h3 className="text-base font-semibold leading-snug sm:text-lg">{world.name}</h3>
                <p className="text-sm text-muted-foreground">{world.description}</p>
                <Planned reason="New worlds are being created" className="w-full max-sm:flex-wrap max-sm:gap-x-2 max-sm:gap-y-0 max-sm:rounded-2xl max-sm:px-2">Coming soon</Planned>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
