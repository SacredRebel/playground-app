import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ArrowLeft,ChevronsLeft,ChevronsRight,MoreHorizontal,UserRound} from 'lucide-react';
import {PageFooter} from '../kit/PageFooter';
import {Glyph} from '../theme/Glyph';
import {ThemeToggle} from '../ThemeToggle';
import MenuDrawer from '../MenuDrawer';
import {useIdentity} from '../../contexts/IdentityContext';
import {useMyCommunities} from '../../hooks/useCommunityParticipation';
import {placeOf,placesFor,PLACES,type Place} from '../../lib/playground/navigation';

// The one app frame round every page: a rail on the left (desktop 232 px or 72 px, tablet 72 px),
// a 56 px title row with the place's tabs, and on a phone a bottom tab bar whose More opens Paul's drawer.
// The content area is the only thing that scrolls; `contain: layout` makes it the box that a page's
// fixed layers (the globe, its filters) are placed in, so they never slide under the rail.

const TitleCtx=createContext<(t:ReactNode)=>void>(()=>{});
// A page names itself in the title row (PageIntro does this for kit pages).
export function usePageTitle(title:ReactNode){
 const set=useContext(TitleCtx);
 useEffect(()=>{set(title);return()=>set(null)},[set,title]);
}

const RAIL_KEY='pg.rail';
const GLOBE=(p:string)=>p==='/'||p.startsWith('/node/');
const ring='outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]';
const glass='border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-[radial-gradient(ellipse_at_0%_0%,var(--pg-glow),var(--pg-card)_55%,var(--pg-bg))]';
const heading={fontFamily:'var(--pg-heading-font)'};

export function AppFrame({children}:{children:ReactNode}){
 const {pathname}=useLocation();
 const navigate=useNavigate();
 const {role,profile}=useIdentity();
 const {data:mine}=useMyCommunities();
 const [title,setTitle]=useState<ReactNode>(null);
 const [stored,setStored]=useState(()=>{try{return localStorage.getItem(RAIL_KEY)!=='narrow'}catch{return true}});
 const [globeWide,setGlobeWide]=useState(false);
 const [more,setMore]=useState(false);
 const globe=GLOBE(pathname);
 // The globe keeps the room: there the rail starts narrow and the choice is not remembered.
 const wide=globe?globeWide:stored;
 const toggle=()=>{if(globe){setGlobeWide(w=>!w);return}setStored(w=>{try{localStorage.setItem(RAIL_KEY,w?'narrow':'wide')}catch{/* private mode */}return !w})};
 useEffect(()=>setMore(false),[pathname]);

 const {place,tab,name}=placeOf(pathname);
 // Back returns to where you came from; opened directly, it goes to the place's first page (or the globe).
 const back=()=>((window.history.state?.idx??0)>0?navigate(-1):navigate(place&&place.to!==pathname?place.to:'/'));
 const community=mine[0];
 const communityPath=community?'/node/'+encodeURIComponent(community.id):null;
 const onCommunity=communityPath===pathname;
 const active=(p:Place)=>p.id==='world'?place?.id==='world'&&!onCommunity:place?.id===p.id;
 const entries=placesFor(role).flatMap(p=>p.id==='world'&&communityPath?[p,{...p,id:'community' as const,label:'My community',emoji:'🏡',to:communityPath,detail:community.name,tabs:[]}]:[p]);

 return (
  <TitleCtx.Provider value={setTitle}>
   <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
    <aside aria-label="Playground" className={'hidden shrink-0 flex-col border-r sm:flex motion-safe:transition-[width] '+glass+(wide?' w-[72px] lg:w-[232px]':' w-[72px]')}>
     <div className="flex h-14 items-center gap-2 px-3">
      <Link to="/" className={'grid h-11 min-w-11 place-items-center rounded-full text-lg font-bold tracking-wide text-[var(--pg-accent)] '+ring} style={heading} aria-label="Playground, the globe">
       <span className={wide?'hidden lg:inline':'hidden'}>Playground</span><span className={wide?'lg:hidden':''} aria-hidden>✦</span>
      </Link>
     </div>
     <nav aria-label="Places" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
      {entries.map(p=>{const on=p.id==='community'?onCommunity:active(p);return(
       <Link key={p.id} to={p.to} aria-current={on?'page':undefined} title={p.label}
        className={'flex min-h-11 items-center gap-3 rounded-full px-3 text-[var(--pg-text)] transition-colors hover:bg-white/[.07] '+ring+(on?' bg-[color-mix(in_srgb,var(--pg-accent)_12%,transparent)] !text-[var(--pg-accent)] ring-1 ring-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)]':'')}>
        <span className="w-6 shrink-0 text-center text-xl" aria-hidden><Glyph e={p.emoji}/></span>
        <span className={'truncate font-medium '+(wide?'hidden lg:inline':'sr-only')}>{p.label}</span>
       </Link>)})}
     </nav>
     <div className="space-y-1 border-t border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] px-3 py-3">
      <Link to="/help" title="Help" aria-current={pathname==='/help'?'page':undefined} className={'flex min-h-11 items-center gap-3 rounded-full px-3 hover:bg-white/[.07] '+ring}>
       <span className="w-6 shrink-0 text-center text-xl" aria-hidden>💛</span><span className={wide?'hidden lg:inline':'sr-only'}>Help</span>
      </Link>
      <div className={'flex flex-col items-center gap-2'+(wide?' lg:flex-row':'')}>
       <Link to="/account" aria-label="My account" title="My account" className={'grid h-11 w-11 shrink-0 place-items-center rounded-full border bg-background '+ring}>
        {profile?.avatar_url?<img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-7 w-7 rounded-full"/>:<UserRound className="h-6 w-6" aria-hidden/>}
       </Link>
       <ThemeToggle/>
       <button type="button" onClick={toggle} aria-label={wide?'Narrow the menu':'Widen the menu'} aria-expanded={wide} className={'hidden h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/[.07] lg:grid '+(wide?'lg:ml-auto ':'')+ring}>
        {wide?<ChevronsLeft className="h-5 w-5" aria-hidden/>:<ChevronsRight className="h-5 w-5" aria-hidden/>}
       </button>
      </div>
     </div>
    </aside>

    <div className="flex min-w-0 flex-1 flex-col">
     {!globe&&<header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] px-4 sm:h-14 sm:px-6 lg:px-8">
      <button type="button" onClick={back} aria-label="Back" title="Back" className={'-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/[.07] '+ring}><ArrowLeft className="h-5 w-5" aria-hidden/></button>
      <h1 className="min-w-0 max-w-[45%] shrink-0 truncate text-lg font-semibold sm:text-xl" style={heading}>{tab&&(title??name)===tab.label?place.label:title??name}</h1>
      {place&&place.tabs.length>0&&<nav aria-label={place.label+' tabs'} className="-my-1 flex min-w-0 flex-1 gap-1 overflow-x-auto py-1">
       {place.tabs.map(t=>{const on=t===tab;return <Link key={t.to} to={t.to} aria-current={on?'page':undefined}
        className={'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors '+ring+(on?' bg-[var(--pg-accent)] text-[var(--pg-on-accent)]':' text-[color-mix(in_srgb,var(--pg-text)_75%,transparent)] hover:bg-white/[.07]')}>{t.label}</Link>})}
      </nav>}
      {(!place||!place.tabs.length)&&<div className="flex-1"/>}
      <Link to="/account" aria-label="My account" className={'grid h-11 w-11 shrink-0 place-items-center rounded-full border bg-background sm:hidden '+ring}>
       {profile?.avatar_url?<img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full"/>:<UserRound className="h-5 w-5" aria-hidden/>}
      </Link>
     </header>}
     <div id="pg-scroll" className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden" style={{contain:'layout'}}>{children}<PageFooter/></div>
     <nav aria-label="Places" className={'grid shrink-0 grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] sm:hidden '+glass}>
      {PLACES.filter(p=>p.id!=='steward').map(p=>{const on=active(p);return(
       <Link key={p.id} to={p.to} aria-current={on?'page':undefined} className={'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs '+ring+(on?' text-[var(--pg-accent)]':' text-[var(--pg-text)]')}>
        <span className="text-xl" aria-hidden><Glyph e={p.emoji}/></span>{p.label}
       </Link>)})}
      <button type="button" onClick={()=>setMore(true)} aria-haspopup="dialog" className={'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-[var(--pg-text)] '+ring}>
       <MoreHorizontal className="h-6 w-6" aria-hidden/>More
      </button>
     </nav>
    </div>
   </div>
   <MenuDrawer isOpen={more} onClose={()=>setMore(false)}/>
  </TitleCtx.Provider>
 );
}
