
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
import Account from "./pages/Account";
import Privacy from "./pages/Privacy";
import Missions from "./pages/Missions";
import MyMissions from "./pages/MyMissions";
import Progress from "./pages/Progress";
import PublicEmbed from "./pages/PublicEmbed";
import Home from "./pages/Home";
import Settings from "./pages/Settings";
import Avatar from "./pages/Avatar";
import Worlds from "./pages/Worlds";
import BlackMountainMasterplan from "./pages/BlackMountainMasterplan";
import FutureEarth from "./pages/FutureEarth";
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
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SettingsProvider>
          <AvatarProvider>
          <ChatProvider>
            <ModalProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <AppRoutes />
                  {!window.location.pathname.startsWith("/embed/") && <GlobalVoiceAgent />}
                </BrowserRouter>
              </TooltipProvider>
            </ModalProvider>
          </ChatProvider>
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
        <Route path="/embed/globe" element={<PublicEmbed kind="globe" />} />
        <Route path="/embed/missions" element={<PublicEmbed kind="missions" />} />
        <Route path="/" element={<Home />} />
        <Route path="/avatar" element={<Avatar />} />
        <Route path="/worlds" element={<Worlds />} />
        <Route path="/worlds/black-mountain" element={<BlackMountainMasterplan />} />
        <Route path="/worlds/future-earth" element={<FutureEarth />} />
        <Route path="/tools" element={<Tools />} />
        {FINANCE_PAGES && <Route path="/invest" element={<Invest />} />}
        <Route path="/create" element={<Create />} />
        {FINANCE_PAGES && <Route path="/wallet" element={<Wallet />} />}
        <Route path="/zomes" element={<Zomes />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/my-assets" element={<Navigate to={FINANCE_PAGES ? "/wallet" : "/"} replace />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/my-missions" element={<MyMissions />} />
        <Route path="/missions" element={<Missions />} />
        <Route path="/missions/:id" element={<Missions />} />
        <Route path="/account" element={<Account />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {activeId && <NodeDetail id={activeId} onClose={close} />}
    </>
  );
}

export default App;
