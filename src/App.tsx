import Connect from './pages/Connect';
import AssetStudio from './pages/AssetStudio';
import MemberDashboard from './pages/MemberDashboard';
import WorldBuilder from './pages/WorldBuilder';
import Guide from './pages/Guide';
import Pathways from './pages/Pathways';
import Residences from './pages/Residences';

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { PageFooter } from "./components/kit/PageFooter";
import { InterfaceThemeProvider } from "./components/theme/InterfaceTheme";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ModalProvider } from "./contexts/ModalContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import { ChatProvider } from "./contexts/ChatContext";
import { AvatarProvider } from "./contexts/AvatarContext";
import { IdentityProvider } from "./contexts/IdentityContext";
import { HumanAvatarProvider } from "./contexts/HumanAvatarContext";
import MissionEditor from "./pages/MissionEditor";
import Practice from "./pages/Practice";
import MyMissions from "./pages/MyMissions";
import StewardReview from "./pages/StewardReview";
import Progress from "./pages/Progress";
import ChallengeAdmin from "./pages/ChallengeAdmin";
import CampaignMissions from "./pages/CampaignMissions";
import WorldChallenges from "./pages/WorldChallenges";
import LandAtlas from "./pages/LandAtlas";
import Explore from "./pages/Explore";
import CommunityAdmin from "./pages/CommunityAdmin";
import CommunityApplications from "./pages/CommunityApplications";
import PublicEmbed from "./pages/PublicEmbed";
import Missions from "./pages/Missions";
import Account from "./pages/Account";
import Privacy from "./pages/Privacy";
import Help from "./pages/Help";
import Home from "./pages/Home";
import MyHome from "./pages/MyHome";
import EnterWorld from "./pages/EnterWorld";
import Settings from "./pages/Settings";
import Avatar from "./pages/Avatar";
import Create from "./pages/Create";
import Invest from "./pages/Invest";
import Wallet from "./pages/Wallet";
import { FINANCE_PAGES } from "./lib/flags";
import Zomes from "./pages/Zomes";
import Projects from "./pages/Projects";
import NodeDetail from "./pages/NodeDetail";
import NotFound from "./pages/NotFound";
import { useModal } from "./contexts/ModalContext";

const queryClient = new QueryClient();

const App = () => {
  const path=window.location.pathname;
  if(path==='/embed/globe'||path==='/embed/missions')return <ThemeProvider><SettingsProvider><PublicEmbed kind={path==='/embed/globe'?'globe':'missions'}/></SettingsProvider></ThemeProvider>;
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SettingsProvider>
          <AvatarProvider>
          <IdentityProvider>
          <InterfaceThemeProvider>
          <HumanAvatarProvider>
          <ChatProvider>
            <ModalProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <AppRoutes />
                </BrowserRouter>
              </TooltipProvider>
            </ModalProvider>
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
  const { pathname, hash } = useLocation();
  useEffect(() => { document.documentElement.classList.add('night'); }, []);
  // A new page starts at its top; a #section link scrolls to that section.
  useEffect(() => { const el = hash && document.getElementById(hash.slice(1)); if (el) el.scrollIntoView(); else window.scrollTo(0, 0); }, [pathname, hash]);
  return null;
}

function AppRoutes() {
  const { activeId, close } = useModal();
  
  return (
    <>
      <NightShell />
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
        <Route path="/mission-editor" element={<MissionEditor />} />
        <Route path="/my-missions" element={<MyMissions />} />
        <Route path="/steward-review" element={<StewardReview />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/challenge-admin" element={<ChallengeAdmin />} />
        <Route path="/team/:id" element={<CampaignMissions team />} />
        <Route path="/challenges/:id" element={<CampaignMissions />} />
        <Route path="/challenges" element={<WorldChallenges />} />
        <Route path="/land-atlas" element={<LandAtlas />} />
        <Route path="/community-admin" element={<CommunityAdmin />} />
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
        <Route path="*" element={<NotFound />} />
      </Routes>
      <PageFooter />
      {activeId && <NodeDetail id={activeId} onClose={close} />}
    </>
  );
}

function NodeCardRoute() {
  const {id}=useParams(); const navigate=useNavigate();
  return <><Home />{id&&<NodeDetail id={id} onClose={()=>navigate('/',{replace:true})}/>}</>;
}

export default App;
