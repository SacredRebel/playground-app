import React, { useEffect, useMemo, useRef, useState } from 'react';
import Globe3D from '../components/Globe3D';
import { UniversalHeader } from '../components/UniversalHeader';
import { useModal } from '../contexts/ModalContext';
import { useNodeCatalog } from '../hooks/useNodes';
import { useMyCommunities } from '../hooks/useCommunityParticipation';
import { GlobeFilters, matchesFilter, type GlobeFilter } from '../components/globe/GlobeFilters';
import type { GlobeApi } from '../components/globe/ClusterLayer';
import ecovillage from '../data/ecovillage-map.json';
import { ImageryCreditPill } from '../components/globe/CloseImageryLayer';
import { DreamIntro, introSeen } from '../components/onboarding/DreamIntro';

export default function Home() {
  const { open } = useModal();
  const { nodes, status } = useNodeCatalog();
  const memberships = useMyCommunities();
  const mine = useMemo(() => new Set(memberships.data.map(m => m.id)), [memberships.data]);
  const [filter, setFilter] = useState<GlobeFilter>('all');
  const [region, setRegion] = useState('all');
  const api = useRef<GlobeApi | null>(null);
  // First open on this device: the dream onboarding plays over the globe, then hands it the screen.
  const [intro, setIntro] = useState(() => !introSeen() && !new URLSearchParams(window.location.search).has('nointro'));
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
      <div className="absolute inset-0 z-10">
        <Globe3D onSelect={open} nodes={shown} api={api} ownCredit={false} />
      </div>
      <div className="relative z-20">
        <UniversalHeader showOnHomePage />
      </div>
      <div data-globe-cover className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-20 px-3">
        <GlobeFilters nodes={nodes} filter={filter} region={region} mine={mine} signedIn={memberships.signedIn || mine.size > 0} onFilter={setFilter} onRegion={setRegion} onPick={pick} />
        {filter === 'mine' && !memberships.signedIn && !mine.size && <p className="mx-auto mt-2 w-fit pg-glass rounded-full px-3 py-1 text-xs">Sign in to see the communities you have joined.</p>}
        {status === 'unavailable' && <p role="alert" className="pg-glass mx-auto mt-2 w-fit rounded-full px-3 py-1 text-xs" style={{ borderColor: "hsl(var(--destructive) / .6)" }}>Live communities could not load. Showing the built-in list.</p>}
        {shown.length === 0 && (filter !== 'mine' || memberships.signedIn) && <p className="mx-auto mt-2 w-fit pg-glass rounded-full px-3 py-1 text-xs">No communities match yet.</p>}
      </div>
      {intro && <DreamIntro onDone={() => setIntro(false)} />}
      <div className="pointer-events-none fixed bottom-2 left-3 right-3 z-20">
        <ImageryCreditPill className="mb-1" />
        <p className="text-[10px] leading-snug text-white/55">Earth imagery: NASA Blue Marble &amp; Black Marble · {ecovillage.attribution} · listed places are not verified</p>
      </div>
    </div>
  );
}
