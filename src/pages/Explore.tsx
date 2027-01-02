import {Fragment, lazy, Suspense, useEffect, useMemo, useState} from 'react';
import {Link, useLocation, useSearchParams} from 'react-router-dom';
import {Search} from 'lucide-react';
import {Fold} from '../components/kit/Section';
import {Page, EmptyState} from '../components/kit/Page';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {Glyph} from '../components/theme/Glyph';
import Globe3D from '../components/Globe3D';
import {SceneSafe} from '../components/kit/SceneSafe';
import {WorldCards} from '../components/community/WorldCards';
import {CommunityCard} from '../components/explore/CommunityCard';
import {WorldsDirectory} from './Worlds';
import {PortalJourney} from './CommunityPortal';
import {useNodeCatalog, type Node} from '../hooks/useNodes';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {isKind, type Kind} from '../data/communities';
import {MovedHere} from '../components/kit/Moved';
import {useNarrow} from '../hooks/useNarrow';
const LandAtlas = lazy(() => import('./LandAtlas'));
const CommunityApplications = lazy(() => import('./CommunityApplications'));
import {mapPoint, presetFor, type View} from '../lib/playground/explore';

const NodeDetail = lazy(() => import('./NodeDetail'));
// A community's card, opened in the page right where it was asked for.
type Opened = {id: string | null; toggle(id: string): void};
const Detail = ({id, toggle}: Opened) => id ? <Suspense fallback={null}><NodeDetail inline key={id} id={id} onClose={() => toggle(id)}/></Suspense> : null;

// Explore: every community and world in one page (it merges Explore Worlds, Communities and the Community portal).
// Views: list, map, globe and the portal journey. Kinds: place-based, online, worlds.
// The old URLs open it with a preset: /communities (list), /worlds (worlds), /portal (portal).
// The view row holds three views of the same list; the portal journey keeps its own address (/portal) and the gold button.
const VIEWS: [View, string, string][] = [['list', 'Cards', '🃏'], ['map', 'Map', '🗺️'], ['globe', 'Globe', '🌍']];
const ALL_VIEWS: View[] = ['list', 'map', 'globe', 'portal'];
const VIEW_KEY = 'pg.explore.view';
const remembered = (): View | null => { try { const v = localStorage.getItem(VIEW_KEY); return v === 'list' || v === 'map' || v === 'globe' ? v : null; } catch { return null; } };
const KINDS: [Kind, string][] = [['all', 'All'], ['place', 'Place-based'], ['online', 'Online'], ['worlds', 'Worlds']];
const PILL = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-4 text-sm transition ';
// Selected is a tint, not the gold fill: the one gold button on the page is its main action.
const ON = 'border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_18%,transparent)] font-semibold';
const LINK = 'inline-flex min-h-11 items-center text-sm underline underline-offset-4';
const OFF = 'border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] hover:border-primary';

export default function Explore() {
  const {pathname} = useLocation();
  const [params, setParams] = useSearchParams();
  const preset = presetFor(pathname);
  // The address wins (?view=, /portal, /worlds); plain /explore opens the view you chose last time.
  const view = (ALL_VIEWS.includes(params.get('view') as View) ? params.get('view') : pathname === '/explore' ? remembered() ?? preset.view : preset.view) as View;
  const kind = (KINDS.some(k => k[0] === params.get('kind')) ? params.get('kind') : preset.kind) as Kind;
  const [q, setQ] = useState('');
  const set = (k: string, v: string) => { const next = new URLSearchParams(params); next.set(k, v); setParams(next, {replace: true}); };
  const choose = (v: View) => { try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode */ } set('view', v); };
  const {nodes, status} = useNodeCatalog();
  const {role} = useIdentity();
  const clear = () => { setQ(''); set('kind', 'all'); };
  const [id, setId] = useState<string | null>(null);
  const opened: Opened = {id, toggle: next => setId(now => (now === next ? null : next))};
  const shown = useMemo(() => nodes.filter(n => isKind(n, kind) && (n.name + ' ' + (n.description ?? '')).toLowerCase().includes(q.trim().toLowerCase())), [nodes, kind, q]);

  return (
    <Page emoji="🌎" eyebrow="Communities and worlds" title="Explore" purpose="Every community and world in one place: as a list, on a map or on the globe. Each community is a map of its own.">
      {/* One search field, one row of filters, and the three views of the same list. */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div role="tablist" aria-label="View" className="grid shrink-0 grid-cols-3 gap-1 rounded-full bg-[color-mix(in_srgb,var(--pg-text)_6%,transparent)] p-1 lg:w-80">
          {VIEWS.map(([v, label, e]) => <button key={v} type="button" role="tab" aria-selected={view === v} aria-controls="explore-view" className={'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] ' + (view === v ? 'bg-[var(--pg-card)] shadow-sm' : 'text-muted-foreground hover:text-[var(--pg-text)]')} onClick={() => choose(v)}><span aria-hidden><Glyph e={e}/></span>{label}</button>)}
        </div>
        {view !== 'portal' && <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} aria-hidden />
          <Input type="search" enterKeyHint="search" aria-label="Search communities" placeholder="Search communities" value={q} onChange={e => setQ(e.target.value)} className="h-11 pl-10" />
        </div>}
      </div>
      {view !== 'portal' && <div role="group" aria-label="Show" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {KINDS.map(([k, label]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => set('kind', k)} className={PILL + 'shrink-0 ' + (kind === k ? ON : OFF)}>{label}</button>)}
        <Link className={LINK + ' ml-auto shrink-0 px-2'} to="/community-applications">Propose a community or land partnership</Link>
        <Link className={LINK + ' shrink-0 px-2'} to="/land-atlas">Land atlas</Link>
        {role === 'admin' && <Link className={LINK + ' shrink-0 px-2'} to="/community-admin">Manage community cards</Link>}
      </div>}
      {view !== 'portal' && <Button asChild className="h-auto w-full whitespace-normal text-center sm:w-auto"><Link to="/portal">Enter through the community portal</Link></Button>}
      {view === 'portal' && <Link className={LINK} to="/explore">Back to every community</Link>}

      <div id="explore-view" role="tabpanel" className="space-y-5">
        {view === 'portal' && <PortalJourney />}
        {view === 'list' && <ListView nodes={shown} kind={kind} status={status} opened={opened} clear={clear} />}
        {view === 'map' && <MapView nodes={shown} opened={opened} />}
        {view === 'globe' && <><div className="pg-scroll-past relative h-[min(64vh,600px)] min-h-72 max-sm:h-[52dvh] overflow-hidden rounded-3xl border"><SceneSafe what="The globe" fallback={<Button variant="outline" onClick={() => set('view', 'list')}>Show the communities as cards</Button>}><Globe3D nodes={shown} onSelect={setId} /></SceneSafe></div><Detail {...opened}/></>}
      </div>
      {/* Pages that moved into Explore; their old addresses open them here. */}
      <div className="space-y-3">
        <MovedHere id="land-atlas" title="Places and proposals" emoji="🗺️" detail="Every place on the land, and what people propose for it"><LandAtlas/></MovedHere>
        <MovedHere id="propose" title="Propose a community" emoji="📝" detail="Put a community on the globe"><CommunityApplications/></MovedHere>
      </div>
    </Page>
  );
}

// What each label means. On a phone it stands under the cards, so the cards come first.
function Labels({status}: {status: string}) {
  return <Fold emoji="🏷️" title="What the labels mean" summary={status === 'published' ? 'Published community directory' : status === 'loading' ? 'Loading directory…' : 'Concept and demo preview — not verified operating communities'}>
    <div className="space-y-2 text-sm">
      <p>Verified = reviewed public provenance and consent. Concept = digital or design idea. Proposal = planned place, not operating. Demo = illustrative. Regional pins never represent a person's location. Online communities have no place: they float above the globe.</p>
    </div></Fold>;
}

function ListView({nodes, kind, status, opened, clear}: {nodes: Node[]; kind: Kind; status: string; opened: Opened; clear(): void}) {
  const narrow = useNarrow();
  const [regions, setRegions] = useState<{region: string; verifiedCount: number}[]>([]);
  useEffect(() => { let active = true; if (backend) backend.rpc('game_world').then(({data, error}) => { if (active && !error) setRegions(data.regionalImpact ?? []); }); return () => { active = false; }; }, []);
  // The open card takes a full row right under its own card; the cards after it fill the row above (grid-flow-dense).
  const cards = (list: Node[]) => <div className="grid grid-flow-row-dense gap-2 sm:gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.map(n => <Fragment key={n.id}><CommunityCard n={n} open={opened.id === n.id} onToggle={() => opened.toggle(n.id)} />{opened.id === n.id && <div className="col-span-full"><Detail {...opened}/></div>}</Fragment>)}</div>;
  return <>
    {kind === 'worlds' && <section aria-labelledby="lemuria-worlds" className="space-y-3 rounded-[2rem] border bg-card/60 p-4 max-sm:border-0 max-sm:bg-transparent max-sm:p-0 sm:p-7">
      <div><h2 id="lemuria-worlds" className="text-lg font-semibold sm:text-2xl">Lemuria's seven worlds</h2><p className="text-sm text-muted-foreground">Concept worlds you can walk in 3D. Each opens in a new tab.</p></div>
      <WorldCards />
    </section>}
    <section aria-labelledby="community-list" className="space-y-3 sm:space-y-4">
      <h2 id="community-list" className="text-lg font-semibold sm:text-2xl">{kind === 'worlds' ? 'Communities with worlds' : 'Regenerative communities'}</h2>
      {!narrow && <Labels status={status}/>}
      {nodes.length === 0 ? <EmptyState emoji="🔎" title="No community matches">Try another kind or word.<div className="mt-3"><Button variant="outline" onClick={clear}>Show all communities</Button></div></EmptyState> : (
        <>
        {cards(nodes.slice(0, 6))}
        {nodes.length > 6 && <Fold emoji="➕" title="More communities" summary="The rest of the list." count={nodes.length - 6}>
          {cards(nodes.slice(6))}
        </Fold>}
      </>)}
      {narrow && <Labels status={status}/>}
    </section>
    {kind === 'worlds' && <WorldsDirectory />}
    <Fold emoji="📍" title="Regional verified mission activity" summary="Verified contributions by region, once ten people in a region have opted in." count={regions.length}>
      {regions.length ? regions.map(r => <p key={r.region}>{r.region}: {r.verifiedCount} verified contributions</p>) : <p>No reportable regional cohorts. A minimum of ten opted-in contributors is required.</p>}
    </Fold>
    <Link className="inline-flex min-h-11 items-center underline" to="/">Return to globe</Link>
  </>;
}

// A flat map from the globe's own day texture (equirectangular): pins stand where the repo has coordinates;
// online communities have no place, so they sit in their own row under the map.
function MapView({nodes, opened}: {nodes: Node[]; opened: Opened}) {
  const places = nodes.filter(n => !n.online), online = nodes.filter(n => n.online);
  return <section aria-label="Map" className="space-y-3">
    <div className="relative aspect-[2/1] w-full overflow-hidden rounded-3xl border bg-[url('/textures/earth-day.jpg')] bg-cover bg-center">
      {places.map(n => { const p = mapPoint(n.lat, n.lng); return (
        <button key={n.id} type="button" aria-expanded={opened.id === n.id} onClick={() => opened.toggle(n.id)} aria-label={`${n.name}, ${n.listed ? 'listed, not verified' : n.status}. Open community card`} title={n.name}
          className="group absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full" style={{left: p.x + '%', top: p.y + '%'}}>
          <span className={'h-3 w-3 rounded-full border-2 border-white shadow transition group-hover:scale-125 ' + (n.listed ? 'bg-muted-foreground' : 'bg-primary')} aria-hidden />
        </button>); })}
    </div>
    <Detail {...opened}/>
    <p className="text-xs text-muted-foreground">Earth imagery: NASA Blue Marble. Pins are property centres or regions from public sources, never a person's location.</p>
    {online.length > 0 && <div className="space-y-2">
      <h2 className="font-semibold">Online · no place</h2>
      <ul className="flex flex-wrap gap-2">{online.map(n => <li key={n.id}><button type="button" aria-expanded={opened.id === n.id} onClick={() => opened.toggle(n.id)} className={PILL + OFF}>{n.name}</button></li>)}</ul>
    </div>}
  </section>;
}
