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
        <Route path="/journal" element={<ProtectedRoute><Journal /></ProtectedRoute>} />
        <Route path="/journal/new" element={<ProtectedRoute><NewTrade /></ProtectedRoute>} />
        <Route path="/journal/edit/:id" element={<ProtectedRoute><NewTrade /></ProtectedRoute>} />
        <Route path="/journal/:id" element={<ProtectedRoute><TradeDetail /></ProtectedRoute>} />
        <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
        <Route path="/goals" element={<ProtectedRoute><Goals /></ProtectedRoute>} />
        <Route path="/notes" element={<ProtectedRoute><Notes /></ProtectedRoute>} />
        <Route path="/cars" element={<ProtectedRoute><Cars /></ProtectedRoute>} />
        <Route path="/risk" element={<ProtectedRoute><RiskManagement /></ProtectedRoute>} />
        <Route path="/ai-insights" element={<ProtectedRoute><AIInsights /></ProtectedRoute>} />
        <Route path="/backtesting" element={<ProtectedRoute><Backtesting /></ProtectedRoute>} />
        <Route path="/strategy-vault" element={<ProtectedRoute><StrategyVault /></ProtectedRoute>} />
        <Route path="/gallery" element={<ProtectedRoute><TradingGallery /></ProtectedRoute>} />
        <Route path="/themes" element={<ProtectedRoute><Themes /></ProtectedRoute>} />
        <Route path="/trading-rules" element={<ProtectedRoute><TradingRules /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><AdvancedAnalytics /></ProtectedRoute>} />
        <Route path="/screener" element={<ProtectedRoute><MarketScreener /></ProtectedRoute>} />
        <Route path="/charts" element={<ProtectedRoute><div /></ProtectedRoute>} />
        <Route path="/import" element={<ProtectedRoute><TradeImporter /></ProtectedRoute>} />
        <Route path="/stats" element={<ProtectedRoute><StatsCenter /></ProtectedRoute>} />
        <Route path="/ai-panel" element={<ProtectedRoute><AIExpertPanel /></ProtectedRoute>} />
        <Route path="/strategy-library" element={<ProtectedRoute><StrategyLibrary /></ProtectedRoute>} />
        <Route path="/risk-command" element={<ProtectedRoute><RiskCommand /></ProtectedRoute>} />
        <Route path="/ai-coach" element={<ProtectedRoute><AICoach /></ProtectedRoute>} />
        <Route path="/replay/:tradeId" element={<ProtectedRoute><TradeReplayStudio /></ProtectedRoute>} />
        <Route path="/ai-intelligence" element={<ProtectedRoute><AIIntelligence /></ProtectedRoute>} />
        <Route path="/progress" element={<ProtectedRoute><ProgressTracker /></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
        <Route path="/broker-hub" element={<ProtectedRoute><BrokerHub /></ProtectedRoute>} />
        <Route path="/journal-de" element={<ProtectedRoute><JournalDE /></ProtectedRoute>} />
        <Route path="/trade-dna" element={<ProtectedRoute><TradeDNA /></ProtectedRoute>} />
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
        <RiskLockdownBanner />
        <AppRoutes />
        <PersistentCharts />
        <AgentChatBubble />
      </BrowserRouter>
    </>
  );
}

const App = () => (
  <ErrorBoundary>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppContent />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
