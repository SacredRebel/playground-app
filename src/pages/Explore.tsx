import {Fragment, lazy, Suspense, useEffect, useMemo, useState} from 'react';
import {Link, useLocation, useSearchParams} from 'react-router-dom';
import {Search} from 'lucide-react';
import {Fold} from '../components/kit/Section';
import {Page, EmptyState} from '../components/kit/Page';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {CONTROL} from '../components/kit/Field';
import {Glyph} from '../components/theme/Glyph';
import Globe3D from '../components/Globe3D';
import {SceneSafe} from '../components/kit/SceneSafe';
import {WorldCards} from '../components/community/WorldCards';
import {WorldsDirectory} from './Worlds';
import {PortalJourney} from './CommunityPortal';
import {useNodeCatalog, type Node} from '../hooks/useNodes';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {isKind, worldsOf, worldEnterPath, PRIVATE_SOURCE, type Kind} from '../data/communities';
import {mapPoint, presetFor, type View} from '../lib/playground/explore';

const NodeDetail = lazy(() => import('./NodeDetail'));
// A community's card, opened in the page right where it was asked for.
type Opened = {id: string | null; toggle(id: string): void};
const Detail = ({id, toggle}: Opened) => id ? <Suspense fallback={null}><NodeDetail inline key={id} id={id} onClose={() => toggle(id)}/></Suspense> : null;

// Explore: every community and world in one page (it merges Explore Worlds, Communities and the Community portal).
// Views: list, map, globe and the portal journey. Kinds: place-based, online, worlds.
// The old URLs open it with a preset: /communities (list), /worlds (worlds), /portal (portal).
const VIEWS: [View, string, string][] = [['list', 'List', '📋'], ['map', 'Map', '🗺️'], ['globe', 'Globe', '🌍'], ['portal', 'Portal', '🚪']];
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
  const view = (VIEWS.some(v => v[0] === params.get('view')) ? params.get('view') : preset.view) as View;
  const kind = (KINDS.some(k => k[0] === params.get('kind')) ? params.get('kind') : preset.kind) as Kind;
  const [q, setQ] = useState('');
  const set = (k: string, v: string) => { const next = new URLSearchParams(params); next.set(k, v); setParams(next, {replace: true}); };
  const {nodes, status} = useNodeCatalog();
  const {role} = useIdentity();
  const clear = () => { setQ(''); set('kind', 'all'); };
  const [id, setId] = useState<string | null>(null);
  const opened: Opened = {id, toggle: next => setId(now => (now === next ? null : next))};
  const shown = useMemo(() => nodes.filter(n => isKind(n, kind) && (n.name + ' ' + (n.description ?? '')).toLowerCase().includes(q.trim().toLowerCase())), [nodes, kind, q]);

  return (
    <Page emoji="🌎" eyebrow="Communities and worlds" title="Explore" purpose="Every community and world in one place: as a list, on a map or on the globe. Each community is a map of its own.">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="View" className="grid w-full grid-cols-4 gap-1 sm:flex sm:w-auto sm:gap-2">
          {VIEWS.map(([v, label, e]) => <button key={v} type="button" role="tab" aria-selected={view === v} aria-controls="explore-view" className={PILL + 'max-sm:px-1 ' + (view === v ? ON : OFF)} onClick={() => set('view', v)}><span aria-hidden><Glyph e={e}/></span>{label}</button>)}
        </div>
        {view !== 'portal' && <div className="flex w-full min-w-0 gap-2 sm:w-auto sm:flex-1">
          <select aria-label="Show" value={kind} onChange={e => set('kind', e.target.value)} className={CONTROL + ' !w-32 shrink-0'}>
            {KINDS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
          <div className="relative min-w-0 flex-1 lg:ml-auto lg:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} aria-hidden />
            <Input aria-label="Search communities" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} className="h-11 pl-10" />
          </div>
        </div>}
      </div>
      {view !== 'portal' && <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Button asChild className="h-auto whitespace-normal text-center"><Link to="/portal">Enter through the community portal</Link></Button>
        <Link className={LINK} to="/community-applications">Propose a community or land partnership</Link>
        <Link className={LINK} to="/land-atlas">Land atlas</Link>
        {role === 'admin' && <Link className={LINK} to="/community-admin">Manage community cards</Link>}
      </div>}

      <div id="explore-view" role="tabpanel" className="space-y-5">
        {view === 'portal' && <PortalJourney />}
        {view === 'list' && <ListView nodes={shown} kind={kind} status={status} opened={opened} clear={clear} />}
        {view === 'map' && <MapView nodes={shown} opened={opened} />}
        {view === 'globe' && <><div className="relative h-[min(64vh,600px)] min-h-72 overflow-hidden rounded-3xl border"><SceneSafe what="The globe" fallback={<Button variant="outline" onClick={() => set('view', 'list')}>Show the communities as cards</Button>}><Globe3D nodes={shown} onSelect={setId} /></SceneSafe></div><Detail {...opened}/></>}
      </div>
    </Page>
  );
}

function ListView({nodes, kind, status, opened, clear}: {nodes: Node[]; kind: Kind; status: string; opened: Opened; clear(): void}) {
  const [regions, setRegions] = useState<{region: string; verifiedCount: number}[]>([]);
  useEffect(() => { let active = true; if (backend) backend.rpc('game_world').then(({data, error}) => { if (active && !error) setRegions(data.regionalImpact ?? []); }); return () => { active = false; }; }, []);
  // The open card takes a full row right under its own card; the cards after it fill the row above (grid-flow-dense).
  const cards = (list: Node[]) => <div className="grid grid-flow-row-dense gap-3 md:grid-cols-2 xl:grid-cols-3">{list.map(n => <Fragment key={n.id}><CommunityCard n={n} opened={opened} />{opened.id === n.id && <div className="col-span-full"><Detail {...opened}/></div>}</Fragment>)}</div>;
  return <>
    {kind === 'worlds' && <section aria-labelledby="lemuria-worlds" className="space-y-3 rounded-[2rem] border bg-card/60 p-5 sm:p-7">
      <div><h2 id="lemuria-worlds" className="text-2xl font-semibold">Lemuria's seven worlds</h2><p className="text-sm text-muted-foreground">Concept worlds you can walk in 3D. Each opens in a new tab.</p></div>
      <WorldCards />
    </section>}
    <section aria-labelledby="community-list" className="space-y-4">
      <h2 id="community-list" className="text-2xl font-semibold">{kind === 'worlds' ? 'Communities with worlds' : 'Regenerative communities'}</h2>
      <Fold emoji="🏷️" title="What the labels mean" summary={status === 'published' ? 'Published community directory' : status === 'loading' ? 'Loading directory…' : 'Concept and demo preview — not verified operating communities'}>
      <div className="space-y-2 text-sm">
        <p>Verified = reviewed public provenance and consent. Concept = digital or design idea. Proposal = planned place, not operating. Demo = illustrative. Regional pins never represent a person's location. Online communities have no place: they float above the globe.</p>
      </div></Fold>
      {nodes.length === 0 ? <EmptyState emoji="🔎" title="No community matches">Try another kind or word.<div className="mt-3"><Button variant="outline" onClick={clear}>Show all communities</Button></div></EmptyState> : (
        <>
        {cards(nodes.slice(0, 6))}
        {nodes.length > 6 && <Fold emoji="➕" title="More communities" summary="The rest of the list." count={nodes.length - 6}>
          {cards(nodes.slice(6))}
        </Fold>}
      </>)}
    </section>
    {kind === 'worlds' && <WorldsDirectory />}
    <Fold emoji="📍" title="Regional verified mission activity" summary="Verified contributions by region, once ten people in a region have opted in." count={regions.length}>
      {regions.length ? regions.map(r => <p key={r.region}>{r.region}: {r.verifiedCount} verified contributions</p>) : <p>No reportable regional cohorts. A minimum of ten opted-in contributors is required.</p>}
    </Fold>
    <Link className="inline-flex min-h-11 items-center underline" to="/">Return to globe</Link>
  </>;
}

function CommunityCard({n, opened}: {n: Node; opened: Opened}) {
  const worlds = worldsOf(n.id);
  return <article className="flex flex-col gap-2 rounded-3xl border bg-card p-5">
    <h3 className="text-xl font-semibold">{n.name}</h3>
    <p className="text-sm capitalize text-muted-foreground">{n.listed ? 'listed' : n.status} · {n.online ? 'online' : n.region}</p>
    <p>{n.description}</p>
    {n.status === 'proposal' && <p className="text-sm">No site access authorized.</p>}
    {(n.mission || worlds.length > 0 || n.source_url || n.url || !n.online) && <Fold title="More about it" summary={worlds.length > 0 ? 'Its worlds, source and links' : 'Source and links'}>
      {n.mission && <p>{n.mission}</p>}
      {worlds.length > 0 && <div className="space-y-1">
        <p className="text-sm font-medium">Its worlds</p>
        <ul className="flex flex-wrap gap-1.5">{worlds.map(w => <li key={w.id}><Link to={worldEnterPath(w)} className="inline-flex min-h-11 items-center rounded-full border px-3 text-sm hover:border-primary">{w.name}</Link></li>)}</ul>
      </div>}
      {n.source_url && (n.source_url.startsWith(PRIVATE_SOURCE)
        ? <p className="text-sm text-muted-foreground">{n.attribution ?? 'Source: EcoVillage-map by Sacred Rebel, Apache-2.0'} (repository not public yet)</p>
        : <a className={LINK} href={n.source_url} target="_blank" rel="noreferrer">Review public source ↗</a>)}
      <div className="flex flex-col items-start">
        {n.url && (n.url.startsWith('/') ? <Link className={LINK} to={n.url}>Explore portal</Link> : <a className={LINK} href={n.url} target="_blank" rel="noreferrer">Explore website ↗</a>)}
        {!n.online && <Link className={LINK} to={'/missions?region=' + encodeURIComponent(n.region)}>Regional missions (not site access)</Link>}
      </div>
    </Fold>}
    <Button variant="outline" className="mt-auto w-fit" aria-expanded={opened.id === n.id} onClick={() => opened.toggle(n.id)}>{opened.id === n.id ? 'Close its card' : 'Open its card'}</Button>
  </article>;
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
