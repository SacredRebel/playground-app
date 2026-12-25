import {createContext,useCallback,useContext,useEffect,useState,type ReactNode} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ArrowLeft,ChevronsLeft,ChevronsRight,Menu,UserRound} from 'lucide-react';
import {PageFooter} from '../kit/PageFooter';
import {TabRow} from '../kit/TabRow';
import {SeedOfLife} from '../kit/Status';
import {Glyph} from '../theme/Glyph';
import {ThemeToggle} from '../ThemeToggle';
import {PhoneMenu} from './PhoneMenu';
import {useIdentity} from '../../contexts/IdentityContext';
import {useMyCommunities} from '../../hooks/useCommunityParticipation';
import {communityHome} from '../../lib/playground/lemuria-membership';
import {HELP,placeHome,placeOf,placesFor,tabsOf,PLACES,type Place} from '../../lib/playground/navigation';
import {FINANCE_PAGES} from '../../lib/flags';

// The one app frame round every page: a side menu with the places and Help (desktop 232 px or 72 px, tablet 72 px),
// a 56 px title row with the place's tabs, and on a phone a bottom bar with the same places and Help.
// The menu names places only; the pages inside a place are its tabs, on top.
// The content area is the only thing that scrolls; `contain: layout` makes it the box that a page's
// fixed layers (the globe, its filters) are placed in, so they never slide under the rail.

const TitleCtx=createContext<(t:ReactNode)=>void>(()=>{});
// The phone's menu button: always the last button on the top right, on a page and on the globe.
const MenuCtx=createContext<()=>void>(()=>{});
export const useOpenMenu=()=>useContext(MenuCtx);
// A page names itself in the title row (PageIntro does this for kit pages). On a tab of a place the tabs and their icons
// already say which page it is, and the side menu or bottom bar says the place: on phone and tablet the title row then
// names nothing aloud (it stays for screen readers); on desktop it shows the place, where there is room beside the tabs.
// The page's own title waits behind its "i" (johny, 23 Dec: icons carry the page, names only where they fit).
export function usePageTitle(title:ReactNode){
 const set=useContext(TitleCtx);
 useEffect(()=>{if(title==null)return;set(title);return()=>set(null)},[set,title]);
}

const RAIL_KEY='pg.rail';
const GLOBE=(p:string)=>p==='/'||p.startsWith('/node/');
const ring='outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pg-bg)]';
// Hover and press tints come from the theme's own text colour, so they show on light themes (Dawn) too.
const hover='hover:bg-[color-mix(in_srgb,var(--pg-text)_8%,transparent)] active:bg-[color-mix(in_srgb,var(--pg-text)_12%,transparent)]';
// A name beside an icon-only rail button, on hover and on keyboard focus (the native title only shows on hover).
const Tip=({show,children}:{show:string;children:ReactNode})=><span role="tooltip" className={'pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[var(--pg-card)] px-3 py-1.5 text-sm font-medium text-[var(--pg-text)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 '+show}>{children}</span>;
const glass='border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-[radial-gradient(ellipse_at_0%_0%,var(--pg-glow),var(--pg-card)_55%,var(--pg-bg))]';
const heading={fontFamily:'var(--pg-heading-font)'};

export function AppFrame({children}:{children:ReactNode}){
 const {pathname,hash}=useLocation();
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
 const openMenu=useCallback(()=>setMore(true),[]),closeMenu=useCallback(()=>setMore(false),[]);
 const behind=more?{inert:''}:{};

 // /my-assets forwards to the Wallet page's own section, so the Assets tab stays the chosen one there.
 const {place,tab,name}=placeOf(pathname==='/wallet'&&hash==='#assets'?'/my-assets':pathname);
 // Back returns to where you came from; opened directly, it goes to the place's first page (or the globe).
 const back=()=>((window.history.state?.idx??0)>0?navigate(-1):navigate(place&&place.to!==pathname?place.to:'/'));
 const community=mine[0];
 const communityPath=community?communityHome(community.id):null;
 const onCommunity=communityPath===pathname;
 const active=(p:Place)=>p.id==='world'?place?.id==='world'&&!onCommunity:place?.id===p.id;
 const tabs=place?tabsOf(place,FINANCE_PAGES):[];
 // Wallet only exists while the finance pages are on (test network); otherwise /my-assets leads back to the globe.
 const shown=(p:Place)=>p.id!=='wallet'||FINANCE_PAGES;
 const entries=placesFor(role).filter(shown).flatMap(p=>p.id==='world'&&communityPath?[p,{...p,id:'community' as const,label:'My community',emoji:'🏡',to:communityPath,detail:community.name,tabs:[]}]:[p]);

 return (
  <TitleCtx.Provider value={setTitle}><MenuCtx.Provider value={openMenu}>
   <div className="pg-sky flex h-dvh w-full overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]">
    <aside aria-label="Playground" className={'relative z-20 hidden shrink-0 flex-col border-r sm:flex [@media(max-height:500px)]:overflow-y-auto [@media(max-height:500px)]:overflow-x-hidden motion-safe:transition-[width] '+glass+(wide?' w-[72px] lg:w-[232px]':' w-[72px]')}>
     <div className="flex h-16 items-center px-3">
      <Link to="/" className={'group relative flex min-h-11 items-center gap-2.5 rounded-full pr-2 text-[var(--pg-accent)] '+ring} style={heading} aria-label="Playground, the globe">
       <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,color-mix(in_srgb,var(--pg-accent)_45%,transparent),color-mix(in_srgb,var(--pg-accent)_12%,transparent)_70%)] text-lg ring-1 ring-[color-mix(in_srgb,var(--pg-accent)_55%,transparent)]"><SeedOfLife className="h-8 w-8"/></span>
       <span className={'text-lg font-bold tracking-wide '+(wide?'hidden lg:inline':'hidden')}>Playground</span>
       <Tip show={wide?'lg:hidden':''}>Playground · the globe</Tip>
      </Link>
     </div>
     <nav aria-label="Places" className={'flex-1 space-y-1.5 px-3 py-2'+(wide?' lg:overflow-y-auto':'')}>
      {entries.map(p=>{const on=p.id==='community'?onCommunity:active(p);return(
       <Link key={p.id} to={p.id==='community'?p.to:placeHome(p,FINANCE_PAGES)} aria-current={on?'page':undefined} aria-label={p.label}
        className={'group relative flex min-h-11 items-center gap-3 rounded-full px-3 text-[var(--pg-text)] transition-colors '+ring+(on?' bg-[color-mix(in_srgb,var(--pg-accent)_14%,transparent)] !text-[var(--pg-accent)] ring-1 ring-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)] before:absolute before:-left-3 before:top-1/2 before:h-6 before:w-1 before:-translate-y-1/2 before:rounded-r-full before:bg-[var(--pg-accent)]':' '+hover)}>
        <span className="w-6 shrink-0 text-center text-xl" aria-hidden><Glyph e={p.emoji}/></span>
        <span className={'truncate font-medium '+(wide?'hidden lg:inline':'sr-only')}>{p.label}</span>
        <Tip show={wide?'lg:hidden':''}>{p.id==='community'?p.detail:p.label}</Tip>
       </Link>)})}
     </nav>
     <div className="space-y-1 border-t border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] px-3 py-3">
      <Link to="/help" aria-label={HELP.label} aria-current={pathname==='/help'?'page':undefined} className={'group relative flex min-h-11 items-center gap-3 rounded-full px-3 '+hover+' '+ring+(pathname==='/help'?' !text-[var(--pg-accent)]':'')}>
       <span className="w-6 shrink-0 text-center text-xl" aria-hidden><Glyph e={HELP.emoji}/></span><span className={'font-medium '+(wide?'hidden lg:inline':'sr-only')}>{HELP.label}</span>
       <Tip show={wide?'lg:hidden':''}>{HELP.detail}</Tip>
      </Link>
      <div className={'flex flex-col items-center gap-2'+(wide?' lg:flex-row':'')}>
       <Link to="/account" aria-label="My account" className={'group relative grid h-11 w-11 shrink-0 place-items-center rounded-full border bg-background '+ring}>
        {profile?.avatar_url?<img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-7 w-7 rounded-full"/>:<UserRound className="h-6 w-6" aria-hidden/>}
        <Tip show={wide?'lg:hidden':''}>My account</Tip>
       </Link>
       <ThemeToggle/>
       <button type="button" onClick={toggle} aria-label={wide?'Narrow the menu':'Widen the menu'} title={wide?'Narrow the menu':'Widen the menu'} aria-expanded={wide} className={'hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_25%,transparent)] lg:grid '+hover+' '+(wide?'lg:ml-auto ':'')+ring}>
        {wide?<ChevronsLeft className="h-5 w-5" aria-hidden/>:<ChevronsRight className="h-5 w-5" aria-hidden/>}
       </button>
      </div>
     </div>
    </aside>

    <div className="flex min-w-0 flex-1 flex-col">
    <div className="relative flex min-h-0 flex-1 flex-col">
     {!globe&&<header {...behind} className="flex min-h-[52px] shrink-0 flex-wrap items-center gap-x-2 border-b sm:gap-x-3 sm:flex-nowrap border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] px-4 sm:h-14 sm:px-6 lg:px-8">
      <button type="button" onClick={back} aria-label="Back" title="Back" className={'-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full '+hover+' '+ring}><ArrowLeft className="h-5 w-5" aria-hidden/></button>
      <h1 className={tab?'sr-only lg:not-sr-only lg:min-w-0 lg:max-w-[30%] lg:shrink-0 lg:truncate lg:text-xl lg:font-semibold':'min-w-0 max-w-full font-semibold max-sm:line-clamp-2 max-sm:text-base max-sm:leading-tight sm:max-w-[45%] sm:shrink-0 sm:truncate sm:text-xl'} style={heading}>{tab?place.label:title??name}</h1>
      {place&&tabs.length>0&&<TabRow label={place.label} tabs={tabs} active={tab} className="-my-1 hidden flex-1 py-1 pr-8 sm:flex lg:pl-3"/>}
      {/* On a phone the same row holds Back, the place's tabs and the menu: one bar, not two. The account stands in the menu and under You. */}
      {place&&tabs.length>0?<div className="contents sm:hidden"><TabRow label={place.label} tabs={tabs} active={tab} max={4} compact className="flex flex-1"/></div>:<div className="flex-1"/>}
      {!(place&&tabs.length>0)&&<Link to="/account" aria-label="My account" className={'grid h-11 w-11 shrink-0 place-items-center rounded-full border bg-background sm:hidden '+ring}>
       {profile?.avatar_url?<img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full"/>:<UserRound className="h-5 w-5" aria-hidden/>}
      </Link>}
      <button type="button" onClick={openMenu} aria-expanded={more} aria-label="Open menu" className={'order-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--pg-fill)] text-[var(--pg-on-accent)] sm:hidden '+ring}><Menu className="h-5 w-5" aria-hidden/></button>
     </header>}
     <div id="pg-scroll" {...behind} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden" style={{contain:'layout'}}>{children}<PageFooter/></div>
     {/* The phone's menu fills this space, over the title row and the page or globe; the bottom bar stays in reach. */}
     {more&&<PhoneMenu onClose={closeMenu}/>}
    </div>
     <nav aria-label="Places" className={'grid shrink-0 auto-cols-fr grid-flow-col border-t pb-[env(safe-area-inset-bottom)] sm:hidden '+glass}>
      {[...PLACES.filter(p=>p.id!=='steward'&&shown(p)).map(p=>({...p,to:placeHome(p,FINANCE_PAGES),on:active(p)})),{...HELP,id:'help',to:HELP.path,on:pathname===HELP.path}].map(p=>{const on=p.on;return(
       <Link key={p.id} to={p.to} onClick={e=>{if(more&&p.to===pathname)e.preventDefault();closeMenu()}} aria-current={on?'page':undefined} className={'flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-xs font-medium '+ring+(on?' text-[var(--pg-accent)]':' text-[var(--pg-text)]')}>
        <span className={'grid h-7 w-12 place-items-center rounded-full text-xl transition-colors duration-150'+(on?' bg-[color-mix(in_srgb,var(--pg-accent)_18%,transparent)]':'')} aria-hidden><Glyph e={p.emoji}/></span>{p.label}
       </Link>)})}
     </nav>
    </div>
   </div>
  </MenuCtx.Provider></TitleCtx.Provider>
 );
}
