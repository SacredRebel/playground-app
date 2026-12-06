import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Box, CalendarDays, ChevronRight, Compass, Gamepad2, Globe2, GraduationCap, House, Leaf, MapPin, Menu, Radio, Search, Settings, Sparkles, UserRound, Users } from 'lucide-react';
import { LemuriaMark } from './LemuriaSidebar';
import { useHigherSelf } from '../hooks/useHigherSelf';
import { useVerifiedProgress } from '../hooks/useVerifiedProgress';
import { useIdentity } from '../contexts/IdentityContext';
import { adapter, isPreview, type MissionSummary } from '../lib/playground/adapter';
import { paths } from '../lib/playground/higher-self';
import { nextRank } from '../lib/playground/ranks';
import { type SanctuaryManifest, type VillageDistrict } from '../lib/playground/sanctuary';
import { useSanctuaryManifest } from '../hooks/useSanctuaryManifest';
import './world-portal-hub.css';

const sanctuary = '/worlds/lemurian-sanctuary';
const village = sanctuary + '?view=village';
const nav = [
  ['/dashboard', 'Home', House], ['/higher-self', 'My Journey', UserRound],
  ['/missions', 'Missions', Leaf], ['/world-portal', 'World Portal', Globe2],
  ['/communities', 'Communities', Users], ['/tools', 'Academy', GraduationCap],
  ['/world-builder', 'Create & Build', Box], ['/challenges', 'Challenges', CalendarDays],
  [village + '#sanctuary-xr', 'AR / VR', Gamepad2], ['/settings', 'Settings', Settings],
] as const;
const cards = [
  ['/higher-self', 'My Higher Self', 'Customize your explorer', Sparkles, 'self'],
  ['/worlds/future-earth', 'Future Earth', 'Explore projects and places', Globe2, 'earth'],
  ['/tools', 'Academy', 'Learning and tools', GraduationCap, 'academy'],
  ['/world-builder', 'Create & Build', 'Design your own world', Box, 'build'],
] as const;

function districtPath(district: VillageDistrict) {
  return village + '&district=' + encodeURIComponent(district.id) + '#village-guide';
}

function VillageMapLink({ manifest }: { manifest?: SanctuaryManifest }) {
  return (
    <Link className="hub-map" to={village + '#village-guide'} aria-label="Open village map">
      {manifest ? <span className="hub-map-plot" aria-hidden="true">
        <span className="hub-map-north">N</span>
        {manifest.districts?.map(district => <span key={district.id} className="hub-map-point" title={district.label}
          style={{ left: (district.x - manifest.bounds.minX) / (manifest.bounds.maxX - manifest.bounds.minX) * 100 + '%',
            top: (district.z - manifest.bounds.minZ) / (manifest.bounds.maxZ - manifest.bounds.minZ) * 100 + '%' }}/>)}
      </span> : <Compass size={30}/>}
      <span>Village map</span>
    </Link>
  );
}

export function WorldPortalHub({ game, onPlay }: { game?: ReactNode; onPlay: () => void }) {
  const gameRegion = useRef<HTMLElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const wasPlaying = useRef(false);
  const playing = Boolean(game);
  useEffect(() => {
    if (playing) gameRegion.current?.focus();
    else if (wasPlaying.current) playButton.current?.focus();
    wasPlaying.current = playing;
  }, [playing]);
  const navigate = useNavigate();
  const { profile, session } = useIdentity();
  const { value } = useHigherSelf();
  const { data: progress, error: progressError } = useVerifiedProgress();
  const [menuOpen, setMenuOpen] = useState(false);
  const upcomingRank = progress && nextRank(progress.verifiedXp);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const { manifest } = useSanctuaryManifest();
  const term = query.trim().toLowerCase();
  const places = term ? manifest?.districts?.filter(district => district.label.toLowerCase().includes(term)) ?? [] : [];
  const [missions, setMissions] = useState<MissionSummary[]>();
  const [missionError, setMissionError] = useState(false);
  const [missionAttempt, setMissionAttempt] = useState(0);
  const name = value.name || profile?.display_name || 'Lemuria Traveler';
  useEffect(() => {
    let active = true;
    adapter.listMissions({ limit: 3 }).then(({ items }) => {
      if (active) setMissions(items);
    }).catch(() => { if (active) setMissionError(true); });
    return () => { active = false; };
  }, [missionAttempt]);

  return (
    <div className="portal-hub">
      <header className="hub-header">
        <Link className="hub-brand" to="/world-portal">
          <LemuriaMark/><span>LEMURIA LIFE<small>PLAYGROUND</small></span>
        </Link>
        <p className="hub-motto">A Living World for a Regenerative Earth</p>
        <div className="hub-search-area"
          onFocus={() => setSearchOpen(true)}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false); }}
          onKeyDown={event => { if (event.key === 'Escape') setSearchOpen(false); }}>
          <form className="hub-search" role="search" onSubmit={event => {
            event.preventDefault();
            const exactPlace = places.find(place => place.label.toLowerCase() === term);
            if (exactPlace) navigate(districtPath(exactPlace));
            else if (term) navigate('/missions?q=' + encodeURIComponent(query.trim()));
          }}>
            <button type="submit" aria-label="Submit portal search"><Search size={17}/></button>
            <input type="search" aria-label="Search missions or places" placeholder="Search missions or places…" value={query}
              onChange={event => { setQuery(event.target.value); setSearchOpen(true); }} maxLength={100}/>
          </form>
          {searchOpen && places.length > 0 && <div className="hub-search-results" aria-label="Matching village places">
            {places.map(place => <Link key={place.id} to={districtPath(place)}>
              <MapPin size={15}/><span>{place.label}</span><ChevronRight size={14}/>
            </Link>)}
          </div>}
        </div>
        <div className="hub-header-links">
          <Link aria-label="Connect inbox" to="/connect"><Bell size={20}/></Link>
          <Link aria-label="Communities" to="/communities"><Users size={21}/></Link>
          <Link aria-label="My account" to="/account"><UserRound size={20}/></Link>
          <button className="hub-menu-toggle" type="button" aria-label="Playground menu" aria-expanded={menuOpen}
            aria-controls="hub-navigation" onClick={() => setMenuOpen(open => !open)}><Menu size={20}/></button>
        </div>
      </header>
      <div className="hub-grid" data-playing={playing}>
        <nav id="hub-navigation" className="hub-nav hub-glass" data-open={menuOpen} aria-label="Playground">
          {nav.map(([to, label, Icon]) => <Link key={label} to={to} onClick={() => setMenuOpen(false)} aria-current={to === '/world-portal' ? 'page' : undefined}><Icon size={19}/>{label}</Link>)}
        </nav>
        <section className="hub-profile hub-glass" aria-labelledby="hub-profile-title">
          <Link to="/higher-self" className="hub-portrait" aria-label="Customize my Higher Self"><UserRound size={58}/></Link>
          <h2 id="hub-profile-title">{name}</h2>
          <p>{paths.find(path => path.id === value.path)?.label}</p>
          <Link to={session ? '/progress' : '/account'} className="hub-progress">
            <span>{progress?.rank ?? 'Verified progress'}</span>
            <strong>{progress ? progress.verifiedXp.toLocaleString() + ' XP' : progressError ? 'Unavailable' : session ? 'View' : 'Sign in'}</strong>
          </Link>
          {progress && upcomingRank && <div className="hub-rank-meter">
            <progress aria-label={'Verified XP toward ' + upcomingRank.rank} value={progress.verifiedXp} max={upcomingRank.xp}/>
            <small>{(upcomingRank.xp - progress.verifiedXp).toLocaleString()} XP to {upcomingRank.rank}</small>
          </div>}
          <div className="hub-profile-links">
            <Link to="/higher-self"><Sparkles/>Higher Self</Link>
            <Link to="/my-missions"><Leaf/>My missions</Link>
            <Link to="/progress"><Globe2/>Impact</Link>
          </div>
        </section>
        {playing ? <section ref={gameRegion} className="hub-game" tabIndex={-1} aria-label="Playable Sanctuary">
          <div className="hub-game-bar"><h1>The World Portal</h1><Link to={sanctuary}>Open full world <ArrowRight size={15}/></Link></div>
          {game}
        </section> : <section className="hub-world" aria-labelledby="hub-title">
          <div className="hub-world-head">
            <h1 id="hub-title">The World Portal</h1>
            <p>Meet · Explore · Collaborate · Create real-world impact</p>
            <nav className="hub-world-nav" aria-label="World activities">
              <Link to={village}><Compass size={17}/>Explore</Link>
              <Link to="/connect"><Users size={17}/>Meet</Link>
              <Link to="/challenges"><CalendarDays size={17}/>Challenges</Link>
              <Link to={village + '#sanctuary-xr'}><Gamepad2 size={18}/>AR / VR</Link>
            </nav>
          </div>
          <VillageMapLink manifest={manifest}/>
          <div className="hub-world-entry">
            <button type="button" ref={playButton} onClick={onPlay}><Gamepad2 size={19}/>Play in Portal</button>
            <button className="hub-full-entry" type="button" onClick={() => navigate(sanctuary)}><Compass size={19}/>Enter Lemuria</button>
            <Link to={village}><MapPin size={18}/>Explore the village</Link>
          </div>
        </section>}
        <aside className="hub-rail" aria-label="Missions and community">
          <section className="hub-focus hub-glass"><Leaf size={23}/><div><h2>Today’s Focus</h2><p>Explore a mission or meet travelers in the Sanctuary.</p></div></section>
          <section className="hub-paper">
            <div className="hub-panel-title"><h2><Leaf size={18}/>{isPreview ? 'Draft Missions' : 'Featured Missions'}</h2><Link to="/missions">View all <ArrowRight size={13}/></Link></div>
            {missionError ? <div><p role="status">Mission library unavailable.</p><button className="hub-mission-retry" type="button" onClick={() => { setMissionError(false); setMissionAttempt(attempt => attempt + 1); }}>Retry loading missions</button></div> : !missions ? <p role="status">Loading missions…</p> : !missions.length ? <p>No published missions yet.</p> : missions.map((mission, index) =>
              <Link className="hub-mission" key={mission.id + ':' + mission.version} to={'/missions/' + encodeURIComponent(mission.id) + '?version=' + mission.version + (isPreview ? '&draft=1' : '')}>
                <span className={'hub-mission-art hub-mission-art-' + index}/><span><strong>{mission.title}</strong><small>{mission.expectedMinutes} min · {isPreview ? 'Draft' : mission.xp + ' XP'}</small></span><ChevronRight size={14}/>
              </Link>)}
          </section>
          <section className="hub-paper">
            <div className="hub-panel-title"><h2><Radio size={18}/>Gather Together</h2></div>
            <div className="hub-gather"><span className="hub-mission-art"/><div><strong>Community Circle</strong><p>Open the Sanctuary to see available room options.</p><Link to={sanctuary}>Enter Sanctuary <ArrowRight size={13}/></Link></div></div>
          </section>
        </aside>
        <nav className="hub-launchers" aria-label="Playground tools">
          {cards.map(([to,title,subtitle,Icon,art]) => <Link to={to} className={'hub-tile hub-tile-' + art} key={to}><Icon size={26}/><span><strong>{title}</strong><small>{subtitle}</small></span><ChevronRight size={17}/></Link>)}
        </nav>
      </div>
    </div>
  );
}
