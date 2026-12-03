import Connect from './pages/Connect';
import SanctuaryJourney from './components/spatial/SanctuaryJourney';
import AssetStudio from './pages/AssetStudio';
import CommunityDesign from './pages/CommunityDesign';
import RegenerativeBridge from './pages/RegenerativeBridge';
import ActivityStudio from './pages/ActivityStudio';
import MemberDashboard from './pages/MemberDashboard';
import WorldBuilder,{BuildFutureEarth} from './pages/WorldBuilder';
import {LemuriaSidebar} from './components/LemuriaSidebar';
import WorldPortal from './pages/WorldPortal';
import {SevenWorlds} from './components/spatial/SevenWorlds';
import {PageHeader as SpatialPageHeader} from './components/PageHeader';

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ModalProvider } from "./contexts/ModalContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import { ChatProvider } from "./contexts/ChatContext";
import { GlobalVoiceAgent } from "./components/GlobalVoiceAgent";
import { AvatarProvider } from "./contexts/AvatarContext";
import { IdentityProvider } from "./contexts/IdentityContext";
import { HumanAvatarProvider } from "./contexts/HumanAvatarContext";
import HigherSelf from "./pages/HigherSelf";
import SpatialJourney from "./pages/SpatialJourney";
import MissionEditor from "./pages/MissionEditor";
import MyMissions from "./pages/MyMissions";
import StewardReview from "./pages/StewardReview";
import Progress from "./pages/Progress";
import ChallengeAdmin from "./pages/ChallengeAdmin";
import CampaignMissions from "./pages/CampaignMissions";
import WorldChallenges from "./pages/WorldChallenges";
import LandAtlas from "./pages/LandAtlas";
import Communities from "./pages/Communities";
import CommunityAdmin from "./pages/CommunityAdmin";
import CommunityApplications from "./pages/CommunityApplications";
import PublicEmbed from "./pages/PublicEmbed";
import Missions from "./pages/Missions";
import Account from "./pages/Account";
import Privacy from "./pages/Privacy";
import Help from "./pages/Help";
import Home from "./pages/Home";
import Settings from "./pages/Settings";
import Avatar from "./pages/Avatar";
import Worlds from "./pages/Worlds";
import Tools from "./pages/Tools";
import Create from "./pages/Create";
import Invest from "./pages/Invest";
import Wallet from "./pages/DevnetWallet";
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
          <HumanAvatarProvider>
          <ChatProvider>
            <ModalProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <div className="lemuria-app-shell"><LemuriaSidebar/><div className="lemuria-workspace"><AppRoutes /></div></div>
                  <GlobalVoiceAgent />
                </BrowserRouter>
              </TooltipProvider>
            </ModalProvider>
          </ChatProvider>
        </HumanAvatarProvider>
        </IdentityProvider>
        </AvatarProvider>
        </SettingsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

function AppRoutes() {
  const { activeId, close } = useModal();
  
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/avatar" element={<Avatar />} />
        <Route path="/worlds" element={<Worlds />} />
        <Route path="/play" element={<Navigate to="/world-portal" replace />} />
        <Route path="/world-portal" element={<WorldPortal />} />
        <Route path="/worlds/lemurian-sanctuary" element={<SanctuaryJourney />} />
        <Route path="/worlds/gallery" element={<main className="min-h-screen bg-background"><SpatialPageHeader/><div className="mx-auto max-w-7xl px-4 pt-24 pb-24"><SevenWorlds/></div></main>} />
        <Route path="/activity-studio" element={<ActivityStudio />} />
        <Route path="/community-design" element={<CommunityDesign />} />
        <Route path="/regenerate" element={<RegenerativeBridge />} />
        <Route path="/world-builder" element={<WorldBuilder />} />
        <Route path="/build-future-earth" element={<BuildFutureEarth />} />
        <Route path="/worlds/future-earth" element={<Worlds />} />
        <Route path="/worlds/black-mountain" element={<Worlds />} />
        <Route path="/tools" element={<Tools />} />
        {FINANCE_PAGES && <Route path="/invest" element={<Invest />} />}
        <Route path="/create" element={<Create />} />
        {FINANCE_PAGES && <Route path="/wallet" element={<Wallet />} />}
        <Route path="/zomes" element={<Zomes />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/my-assets" element={<Navigate to={FINANCE_PAGES ? "/wallet" : "/"} replace />} />
        <Route path="/higher-self" element={<HigherSelf />} />
        <Route path="/spatial" element={<SpatialJourney />} />
        <Route path="/mission-editor" element={<MissionEditor />} />
        <Route path="/my-missions" element={<MyMissions />} />
        <Route path="/steward-review" element={<StewardReview />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/challenge-admin" element={<ChallengeAdmin />} />
        <Route path="/team/:id" element={<CampaignMissions team />} />
        <Route path="/challenges/:id" element={<CampaignMissions />} />
        <Route path="/challenges" element={<WorldChallenges />} />
        <Route path="/land-atlas" element={<LandAtlas />} />
        <Route path="/communities" element={<Communities />} />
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
      {activeId && <NodeDetail id={activeId} onClose={close} />}
    </>
  );
}

export default App;
