
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation, useNavigationType } from "react-router-dom";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { AppFrame } from "./components/frame/AppFrame";
import { PanelFrame } from "./components/frame/PanelFrame";
import { isPanel } from "./lib/playground/panel";
import { StaffOnly } from "./components/frame/StaffOnly";
import { InterfaceThemeProvider, syncBrowserBar } from "./components/theme/InterfaceTheme";
import { ThemeProvider } from "./contexts/ThemeContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import { ChatProvider } from "./contexts/ChatContext";
import { AvatarProvider } from "./contexts/AvatarContext";
import { IdentityProvider } from "./contexts/IdentityContext";
import { HumanAvatarProvider } from "./contexts/HumanAvatarContext";
import { FINANCE_PAGES } from "./lib/flags";
import { SafetyNet, CrashScreen } from "./components/kit/SafetyNet";
import { LoadingCards, SceneLoader } from "./components/kit/Status";
import { ConfirmProvider } from "./components/kit/Confirm";

// Pages load on demand: the first screen no longer waits for every page of the app.
const Connect = lazy(() => import('./pages/Connect'));
const AssetStudio = lazy(() => import('./pages/AssetStudio'));
const MemberDashboard = lazy(() => import('./pages/MemberDashboard'));
const WorldBuilder = lazy(() => import('./pages/WorldBuilder'));
const MissionEditor = lazy(() => import('./pages/MissionEditor'));
const Practice = lazy(() => import('./pages/Practice'));
const Guide = lazy(() => import('./pages/Guide'));
const Pathways = lazy(() => import('./pages/Pathways'));
const Residences = lazy(() => import('./pages/Residences'));
const MyMissions = lazy(() => import('./pages/MyMissions'));
const StewardReview = lazy(() => import('./pages/StewardReview'));
const Progress = lazy(() => import('./pages/Progress'));
const ChallengeAdmin = lazy(() => import('./pages/ChallengeAdmin'));
const CampaignMissions = lazy(() => import('./pages/CampaignMissions'));
const WorldChallenges = lazy(() => import('./pages/WorldChallenges'));
const LandAtlas = lazy(() => import('./pages/LandAtlas'));
const Explore = lazy(() => import('./pages/Explore'));
const CommunityAdmin = lazy(() => import('./pages/CommunityAdmin'));
const CommunityApplications = lazy(() => import('./pages/CommunityApplications'));
const PublicEmbed = lazy(() => import('./pages/PublicEmbed'));
const Missions = lazy(() => import('./pages/Missions'));
const Account = lazy(() => import('./pages/Account'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Help = lazy(() => import('./pages/Help'));
const Home = lazy(() => import('./pages/Home'));
const MyHome = lazy(() => import('./pages/MyHome'));
const EnterWorld = lazy(() => import('./pages/EnterWorld'));
const Settings = lazy(() => import('./pages/Settings'));
const Avatar = lazy(() => import('./pages/Avatar'));
const Create = lazy(() => import('./pages/Create'));
const Invest = lazy(() => import('./pages/Invest'));
const Wallet = lazy(() => import('./pages/Wallet'));
const Zomes = lazy(() => import('./pages/Zomes'));
const Projects = lazy(() => import('./pages/Projects'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Style = lazy(() => import('./pages/Style'));

const queryClient = new QueryClient();

const App = () => {
  const path=window.location.pathname;
  if(path==='/embed/globe'||path==='/embed/missions')return <ThemeProvider><SettingsProvider><Suspense fallback={null}><PublicEmbed kind={path==='/embed/globe'?'globe':'missions'}/></Suspense></SettingsProvider></ThemeProvider>;
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SettingsProvider>
          <AvatarProvider>
          <IdentityProvider>
          <InterfaceThemeProvider>
          <HumanAvatarProvider>
          <ChatProvider>
              <TooltipProvider>
                <Toaster />
                <ConfirmProvider>
                  <BrowserRouter>
                    <AppRoutes />
                  </BrowserRouter>
                </ConfirmProvider>
              </TooltipProvider>
          </ChatProvider>
        </HumanAvatarProvider>
        </InterfaceThemeProvider>
        </IdentityProvider>
        </AvatarProvider>
        </SettingsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

// Every page shares the night/gold shell (its colours follow the person's theme); the class sits on <html> so portals follow.
function NightShell() {
  const { pathname, hash, key } = useLocation();
  const navType = useNavigationType();
  // Where each visited page was scrolled to, so Back (and Forward) return to the same place.
  const scrolled = useRef(new Map<string, number>());
  useEffect(() => { const el = document.getElementById('pg-scroll'); if (!el) return; const save = () => scrolled.current.set(key, el.scrollTop); el.addEventListener('scroll', save, { passive: true }); return () => el.removeEventListener('scroll', save); }, [key, pathname]);
  useEffect(() => { document.documentElement.classList.add('night'); }, []);
  // The globe and the walkable scenes are always dark (Paul's look); every other page follows the light switch.
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-pg-scene', pathname === '/' || SCENES.some(([p]) => pathname.startsWith(p))); syncBrowserBar(); }, [pathname]);
  // A new page starts at its top; a #section link scrolls to that section.
  // Back and Forward return to where that page was scrolled to (the page may still be loading, so it tries for a moment).
  useEffect(() => {
    const box = document.getElementById('pg-scroll'), y = navType === 'POP' ? scrolled.current.get(key) : undefined;
    if (box && y) { const until = performance.now() + 1500; const go = () => { box.scrollTop = y; if (Math.abs(box.scrollTop - y) > 2 && performance.now() < until) requestAnimationFrame(go); }; go(); return; }
    const el = hash && document.getElementById(hash.slice(1)); if (el) el.scrollIntoView(); else box?.scrollTo(0, 0);
  // Only a new page or section moves the scroll; a changed filter in the address (same page) does not.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hash]);
  return null;
}

function AppRoutes() {
  const { pathname, search } = useLocation();

  // A world opened full screen (Walk mode) keeps its own slim bar; every other page sits in the frame.
  const content = (
      <SafetyNet resetKey={pathname} fallback={retry => <CrashScreen onRetry={retry} />}>
      <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<MyHome />} />
        <Route path="/enter/:communityId" element={<EnterWorld />} />
        <Route path="/avatar" element={<Avatar />} />
        {/* Explore merges Explore Worlds, Communities and the Community portal; the old URLs open it with a preset view. */}
        <Route path="/explore/black-mountain" element={<Residences />} />
        <Route path="/pathways" element={<Pathways />} />
        <Route path="/guide" element={<Guide />} />
        {["/explore", "/worlds", "/communities", "/portal"].map(path => <Route key={path} path={path} element={<Explore />} />)}
        <Route path="/node/:id" element={<NodeCardRoute />} />
        {["/world-portal", "/play", "/activity-studio", "/community-design", "/build-future-earth", "/spatial", "/regenerate", "/worlds/*"].map(path => <Route key={path} path={path} element={<Navigate to="/node/lemuria" replace />} />)}
        <Route path="/world-builder" element={<WorldBuilder />} />
        <Route path="/tools" element={<Navigate to={{ pathname: "/create", hash: "#tools" }} replace />} />
        {FINANCE_PAGES && <Route path="/invest" element={<Invest />} />}
        <Route path="/create" element={<Create />} />
        {FINANCE_PAGES && <Route path="/wallet" element={<Wallet />} />}
        <Route path="/zomes" element={<Zomes />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/my-assets" element={<Navigate to={FINANCE_PAGES ? { pathname: "/wallet", hash: "#assets" } : "/"} replace />} />
        <Route path="/higher-self" element={<Navigate to="/avatar" replace />} />
        <Route path="/higher-self/practice" element={<Practice />} />
        <Route path="/mission-editor" element={<StaffOnly><MissionEditor /></StaffOnly>} />
        <Route path="/my-missions" element={<MyMissions />} />
        <Route path="/steward-review" element={<StaffOnly><StewardReview /></StaffOnly>} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/challenge-admin" element={<StaffOnly><ChallengeAdmin /></StaffOnly>} />
        <Route path="/team/:id" element={<CampaignMissions team />} />
        <Route path="/challenges/:id" element={<CampaignMissions />} />
        <Route path="/challenges" element={<WorldChallenges />} />
        <Route path="/land-atlas" element={<LandAtlas />} />
        <Route path="/community-admin" element={<StaffOnly><CommunityAdmin /></StaffOnly>} />
        <Route path="/community-applications" element={<CommunityApplications />} />
        <Route path="/missions" element={<Missions />} />
        <Route path="/missions/:id" element={<Missions />} />
        <Route path="/dashboard" element={<MemberDashboard />} />
        <Route path="/connect" element={<Connect />} />
        <Route path="/asset-studio" element={<AssetStudio />} />
        <Route path="/account" element={<Account />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/help" element={<Help />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/style" element={<Style />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      </SafetyNet>
  );
  // ?panel=1 on /avatar or /wallet: the bare page, for a community world's in-game panel.
  return <><NightShell />{pathname.startsWith('/enter/') ? content : isPanel(pathname, search) ? <PanelFrame>{content}</PanelFrame> : <AppFrame>{content}</AppFrame>}</>;
}

// While a page's code arrives: the full-screen scenes get the scene loader, every other page its header and soft placeholder cards.
const SCENES: [string, string][] = [['/node/', 'the globe'], ['/home', 'your space'], ['/enter/', 'the world']];
function RouteLoading() {
  const { pathname } = useLocation();
  if (pathname === '/') return <SceneLoader what="the globe" />;
  const scene = SCENES.find(([p]) => pathname.startsWith(p));
  if (scene) return <SceneLoader what={scene[1]} />;
  return (
    <main className="space-y-5 px-4 py-5 sm:px-6 lg:px-8"><LoadingCards /></main>
  );
}

function NodeCardRoute() {
  return <Home node={useParams().id} />;
}

export default App;
