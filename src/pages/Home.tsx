import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Globe3D from '../components/Globe3D';
import { UniversalHeader } from '../components/UniversalHeader';
import { useNodeCatalog } from '../hooks/useNodes';
import { useMyCommunities } from '../hooks/useCommunityParticipation';
import { GlobeFilters, matchesFilter, type GlobeFilter } from '../components/globe/GlobeFilters';
import type { GlobeApi } from '../components/globe/ClusterLayer';
import ecovillage from '../data/ecovillage-map.json';
import { ImageryCreditPill } from '../components/globe/CloseImageryLayer';
import { DreamIntro, introSeen, type IntroStage } from '../components/onboarding/DreamIntro';

const NodeDetail = lazy(() => import('./NodeDetail'));

// `node`: the place named in the address (/node/:id); its card is open beside the globe.
export default function Home({ node }: { node?: string }) {
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string | null>(null);
  const open = useCallback((id: string) => { if (node) navigate('/node/' + id, { replace: true }); else setPicked(id); }, [node, navigate]);
  const card = node ?? picked;
  const { nodes, status } = useNodeCatalog();
  const memberships = useMyCommunities();
  const mine = useMemo(() => new Set(memberships.data.map(m => m.id)), [memberships.data]);
  const [filter, setFilter] = useState<GlobeFilter>('all');
  const [region, setRegion] = useState('all');
  const api = useRef<GlobeApi | null>(null);
  // First open on this device: the light, then the welcome beside the globe, then the globe has the screen.
  // A link straight to a place opens the place; the welcome waits for the first visit to the globe itself.
  const [intro, setIntro] = useState<IntroStage>(() => !node && !introSeen() && !new URLSearchParams(window.location.search).has('nointro') ? 'light' : 'done');
  const welcoming = intro === 'light' || intro === 'reveal' || intro === 'ask';
  const shown = useMemo(() => nodes.filter(n => matchesFilter(n, filter, mine) && (region === 'all' || n.region === region)), [nodes, filter, region, mine]);

  useEffect(() => {
    document.body.classList.add('home-page');
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.classList.remove('home-page');
      document.body.style.overflow = 'auto';
    };
  }, []);

  // Search reaches every node: if the current filter hides it, show everything again first.
  const pick = (id: string) => {
    const visible = shown.some(n => n.id === id);
    if (!visible) { setFilter('all'); setRegion('all'); }
    // One flight all the way down; the card opens when it lands, so it never hides the trip.
    setTimeout(() => api.current?.flyTo(id, { card: true, then: () => open(id) }), visible ? 0 : 80);
  };

  return (
    <div className="w-full h-screen relative overflow-hidden">
      {/* The Earth needs deep space behind it in every theme. */}
      <div className="fixed inset-0 w-full h-full" style={{ background: 'radial-gradient(ellipse at 50% 45%, color-mix(in srgb, var(--pg-glow) 55%, #050814) 0%, #070a16 55%, #02030a 100%)', zIndex: 0 }} />
      {/* During the welcome the globe is scenery and stands aside for the words; landing brings it to the middle, with its places. */}
      <div data-welcoming={welcoming || undefined} {...(welcoming ? { inert: '' } : {})} className="pg-globe-stage absolute inset-0 z-10">
        <Globe3D onSelect={open} nodes={shown} api={api} ownCredit={false} covered={intro === 'light'} opening={!node} />
      </div>
      <div className="relative z-20">
        <UniversalHeader showOnHomePage />
      </div>
      <div data-globe-cover hidden={welcoming} className="pg-clear-panel pointer-events-none fixed inset-x-0 top-[4.5rem] z-20 px-3 sm:top-20 sm:px-4">
        <GlobeFilters nodes={nodes} filter={filter} region={region} mine={mine} signedIn={memberships.signedIn || mine.size > 0} onFilter={setFilter} onRegion={setRegion} onPick={pick} />
        {filter === 'mine' && !memberships.signedIn && !mine.size && <p className="mx-auto mt-2 w-fit pg-glass rounded-full px-3 py-1 text-xs">Sign in to see the communities you have joined.</p>}
        {status === 'unavailable' && <p role="alert" className="pg-glass mx-auto mt-2 w-fit rounded-full px-3 py-1 text-xs" style={{ borderColor: "hsl(var(--destructive) / .6)" }}>Live communities could not load. Showing the built-in list.</p>}
        {shown.length === 0 && (filter !== 'mine' || memberships.signedIn) && <p className="mx-auto mt-2 w-fit pg-glass rounded-full px-3 py-1 text-xs">No communities match yet.</p>}
      </div>
      {/* The place's card opens in the page, beside the globe; its own quiet wait never covers the globe with the loader. */}
      {card && <Suspense fallback={null}><NodeDetail key={card} id={card} page={Boolean(node)} onClose={() => (node ? navigate('/', { replace: true }) : setPicked(null))} /></Suspense>}
      {intro !== 'done' && <DreamIntro stage={intro} setStage={setIntro} />}
      <div className="pg-clear-panel pointer-events-none fixed bottom-2 left-3 right-3 z-20">
        <ImageryCreditPill className="mb-1" />
        <p className="text-[11px] leading-snug text-white/75">Earth imagery: NASA Blue Marble &amp; Black Marble · {ecovillage.attribution} · listed places are not verified</p>
      </div>
    </div>
  );
}
