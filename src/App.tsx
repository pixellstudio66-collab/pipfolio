import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ThemeBackground } from "@/components/ThemeBackground";
import { DailyLossAlert } from "@/components/DailyLossAlert";
import { CommandPalette, useCommandPalette } from "@/components/ui/command-palette";
import { AgentChatBubble } from "@/components/AIAgent/AgentChatBubble";
import { RiskLockdownBanner } from "@/components/RiskLockdownBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppShell } from "@/components/layout/AppShell";
import { SidebarStateProvider } from "@/hooks/useSidebarState";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Journal from "./pages/Journal";
import NewTrade from "./pages/NewTrade";
import Calendar from "./pages/Calendar";
import Goals from "./pages/Goals";
import Notes from "./pages/Notes";
import Cars from "./pages/Cars";
import RiskManagement from "./pages/RiskManagement";
import AIInsights from "./pages/AIInsights";
import Backtesting from "./pages/Backtesting";
import StrategyVault from "./pages/StrategyVault";
import TradingGallery from "./pages/TradingGallery";
import Themes from "./pages/Themes";
import TradingRules from "./pages/TradingRules";
import NotFound from "./pages/NotFound";
import AdvancedAnalytics from "./pages/AdvancedAnalytics";
import MarketScreener from "./pages/MarketScreener";
import { PersistentCharts } from "@/components/PersistentCharts";
import TradeImporter from "./pages/TradeImporter";
import StatsCenter from "./pages/StatsCenter";
import AIExpertPanel from "./pages/AIExpertPanel";
import StrategyLibrary from "./pages/StrategyLibrary";
import TradeDetail from "./pages/TradeDetail";
import RiskCommand from "./pages/RiskCommand";
import AICoach from "./pages/AICoach";
import TradeReplayStudio from "./pages/TradeReplayStudio";
import AIIntelligence from "./pages/AIIntelligence";
import ProgressTracker from "./pages/ProgressTracker";
import Leaderboard from "./pages/Leaderboard";
import BrokerHub from "./pages/BrokerHub";
import JournalDE from "./pages/JournalDE";
import TradeDNA from "./pages/TradeDNA";
import AISetupFinder from "./pages/AISetupFinder";
import PerformanceLab from "./pages/PerformanceLab";
import BehavioralEngine from "./pages/BehavioralEngine";
import SharedView from "./pages/SharedView";
import ShareCenter from "./pages/ShareCenter";
import AIHub from "./pages/AIHub";
import PfHome from "./pages/pipfolio/PfHome";
import PfCalendar from "./pages/pipfolio/PfCalendar";
import PfPerformance from "./pages/pipfolio/PfPerformance";
import PfAI from "./pages/pipfolio/PfAI";

const queryClient = new QueryClient();

/** Protected page wrapped in the universal sidebar + centered shell. */
function Shell({ children, width }: { children: React.ReactNode; width?: "default" | "wide" | "full" }) {
  return (
    <ProtectedRoute>
      <AppShell width={width}>{children}</AppShell>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  const { open, setOpen } = useCommandPalette();
  
  return (
    <>
      <CommandPalette open={open} onOpenChange={setOpen} />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/journal" element={<Shell width="wide"><Journal /></Shell>} />
        <Route path="/journal/new" element={<Shell><NewTrade /></Shell>} />
        <Route path="/journal/edit/:id" element={<Shell><NewTrade /></Shell>} />
        <Route path="/journal/:id" element={<Shell><TradeDetail /></Shell>} />
        <Route path="/calendar" element={<Shell width="wide"><Calendar /></Shell>} />
        <Route path="/profile" element={<Shell><Profile /></Shell>} />
        <Route path="/profile/:username" element={<Shell><Profile /></Shell>} />
        <Route path="/goals" element={<Shell><Goals /></Shell>} />
        <Route path="/notes" element={<Shell><Notes /></Shell>} />
        <Route path="/cars" element={<Shell width="wide"><Cars /></Shell>} />
        <Route path="/risk" element={<Shell><RiskManagement /></Shell>} />
        <Route path="/ai-insights" element={<Shell><AIInsights /></Shell>} />
        <Route path="/backtesting" element={<Shell width="wide"><Backtesting /></Shell>} />
        <Route path="/strategy-vault" element={<Shell width="wide"><StrategyVault /></Shell>} />
        <Route path="/gallery" element={<Shell width="wide"><TradingGallery /></Shell>} />
        <Route path="/themes" element={<Shell><Themes /></Shell>} />
        <Route path="/trading-rules" element={<ProtectedRoute><TradingRules /></ProtectedRoute>} />
        <Route path="/analytics" element={<Shell width="wide"><AdvancedAnalytics /></Shell>} />
        <Route path="/screener" element={<ProtectedRoute><MarketScreener /></ProtectedRoute>} />
        <Route path="/charts" element={<ProtectedRoute><div /></ProtectedRoute>} />
        <Route path="/import" element={<ProtectedRoute><TradeImporter /></ProtectedRoute>} />
        <Route path="/stats" element={<ProtectedRoute><StatsCenter /></ProtectedRoute>} />
        <Route path="/ai-panel" element={<ProtectedRoute><AIExpertPanel /></ProtectedRoute>} />
        <Route path="/strategy-library" element={<ProtectedRoute><StrategyLibrary /></ProtectedRoute>} />
        <Route path="/risk-command" element={<ProtectedRoute><RiskCommand /></ProtectedRoute>} />
        <Route path="/ai-coach" element={<ProtectedRoute><AICoach /></ProtectedRoute>} />
        <Route path="/replay/:tradeId" element={<ProtectedRoute><TradeReplayStudio /></ProtectedRoute>} />
        <Route path="/ai-hub" element={<Shell width="wide"><AIHub /></Shell>} />
        <Route path="/ai-intelligence" element={<ProtectedRoute><AIIntelligence /></ProtectedRoute>} />
        <Route path="/progress" element={<ProtectedRoute><ProgressTracker /></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
        <Route path="/broker-hub" element={<ProtectedRoute><BrokerHub /></ProtectedRoute>} />
        <Route path="/journal-de" element={<Shell width="wide"><JournalDE /></Shell>} />
        <Route path="/trade-dna" element={<Shell><TradeDNA /></Shell>} />
        <Route path="/setup-finder" element={<ProtectedRoute><AISetupFinder /></ProtectedRoute>} />
        <Route path="/performance-lab" element={<ProtectedRoute><PerformanceLab /></ProtectedRoute>} />
        <Route path="/behavioral" element={<ProtectedRoute><BehavioralEngine /></ProtectedRoute>} />
        <Route path="/shared/:type/:token" element={<SharedView />} />
        <Route path="/settings/sharing" element={<ProtectedRoute><ShareCenter /></ProtectedRoute>} />
        <Route path="/pipfolio" element={<PfHome />} />
        <Route path="/pipfolio/calendar" element={<PfCalendar />} />
        <Route path="/pipfolio/performance" element={<PfPerformance />} />
        <Route path="/pipfolio/ai" element={<PfAI />} />
        <Route path="*" element={<NotFound />} />
      </Routes>

    </>
  );
}

function AppContent() {
  return (
    <>
      <ThemeBackground />
      <DailyLossAlert />
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <SidebarStateProvider>
          <RiskLockdownBanner />
          <AppRoutes />
          <PersistentCharts />
          <AgentChatBubble />
        </SidebarStateProvider>
      </BrowserRouter>
    </>
  );
}

const App = () => (
  <ErrorBoundary>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={180} skipDelayDuration={100}>
          <AppContent />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
