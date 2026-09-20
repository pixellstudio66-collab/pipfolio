import { useTrades } from "@/hooks/useTrades";
import { calculateAdvancedMetrics } from "@/utils/advancedMetrics";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { KPIBlock } from "@/components/dashboard/KPIBlock";
import { TodayFocusBlock } from "@/components/dashboard/TodayFocusBlock";
import { QuickActionsBlock } from "@/components/dashboard/QuickActionsBlock";
import { DailyJournalSection } from "@/components/dashboard/DailyJournalSection";
import { TradesSection } from "@/components/dashboard/TradesSection";
import { TradingCalendarSection } from "@/components/dashboard/TradingCalendarSection";
import { AnalyticsSection } from "@/components/dashboard/AnalyticsSection";
import { MindsetRulesBlock } from "@/components/dashboard/MindsetRulesBlock";
import { CommandKPIGrid } from "@/components/dashboard/CommandKPIGrid";
import { InteractiveEquityCurve } from "@/components/dashboard/InteractiveEquityCurve";
import { HeatmapSuite } from "@/components/dashboard/HeatmapSuite";
import { PipfolioHeroKPIs } from "@/components/dashboard/PipfolioHeroKPIs";
import { DashboardTopRow } from "@/components/dashboard/DashboardTopRow";
import { TradeScoreRadar } from "@/components/dashboard/TradeScoreRadar";
import { TradingActivityHeatmap } from "@/components/dashboard/TradingActivityHeatmap";
import { PipfolioKPIStrip } from "@/components/dashboard/PipfolioKPIStrip";
import { AIInsightsFeed } from "@/components/dashboard/AIInsightsFeed";
import { CoachCompanion } from "@/components/dashboard/CoachCompanion";

import { Skeleton } from "@/components/ui/skeleton";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { ShareModal } from "@/components/sharing/ShareModal";
import { DashboardModeSwitcher } from "@/components/dashboard/DashboardModeSwitcher";
import { useDashboardLayout, WidgetId } from "@/hooks/useDashboardLayout";

const DashboardContent = () => {
  const { trades, isLoading } = useTrades();
  const { settings } = useRiskSettings();
  const { user } = useAuth();
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";
  const [showLegacy, setShowLegacy] = useState(false);
  const { mode, setMode, layout, toggleWidget, moveWidget, resetLayout } = useDashboardLayout();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex">
        <div style={{ width: sidebarWidth }} className="bg-card/80 border-r border-border/50 shrink-0" />
        <div className="flex-1 p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <Skeleton className="h-24 w-full" />
            <div className="grid grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-28 w-full" />)}
            </div>
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const metrics = calculateAdvancedMetrics(trades);
  const startingBalance = settings?.account_balance || 0;

  // Legacy KPI values
  const now = new Date();
  const monthTrades = trades.filter(t => {
    const d = new Date(t.entry_date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && t.exit_price !== null;
  });
  const monthPnL = monthTrades.reduce((s, t) => s + calculateTradeMetrics(t).pnlNet, 0);

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const displayName = (user?.user_metadata?.full_name as string) || (user?.email?.split("@")[0]) || "Trader";

  const widgets: Record<WidgetId, JSX.Element> = {
    topRow: <DashboardTopRow trades={trades} startingBalance={startingBalance} />,
    heroKPIs: <PipfolioHeroKPIs metrics={metrics} trades={trades} startingBalance={startingBalance} />,
    coach: <CoachCompanion trades={trades} />,
    insights: <AIInsightsFeed trades={trades} />,
    radar: <TradeScoreRadar metrics={metrics} />,
    activity: <TradingActivityHeatmap trades={trades} />,
    kpiStrip: <PipfolioKPIStrip metrics={metrics} />,
    equity: <InteractiveEquityCurve trades={trades} startingBalance={startingBalance} />,
    commandGrid: <CommandKPIGrid metrics={metrics} />,
    heatmaps: <HeatmapSuite trades={trades} />,
  };

  const legacyBlocks = (
    <div className="space-y-6">
      <KPIBlock
        monthPnL={monthPnL}
        winRate={metrics.winRate}
        disciplineScore={10}
        maxDrawdown={metrics.maxDrawdownPercent}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <TodayFocusBlock />
        <QuickActionsBlock />
        <MindsetRulesBlock />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DailyJournalSection />
        <TradesSection />
      </div>
      <TradingCalendarSection />
      <AnalyticsSection />
    </div>
  );


  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          {/* Greeting */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex items-start justify-between flex-wrap gap-4"
          >
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                <span className="text-white/95">{greeting}, </span>
                <span className="pf-gradient-text">{displayName}</span>
              </h1>
              <p className="text-sm text-white/55 mt-1">Here's your trading performance overview</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ShareModal resourceType="dashboard" defaultTitle="My dashboard" />
              <ShareModal resourceType="equity" defaultTitle="My equity curve" />
              <ShareModal resourceType="calendar" defaultTitle="My trading calendar" />
            </div>
          </motion.div>

          {/* Today / Balance / Streak / Monthly / Extremes */}
          <DashboardTopRow trades={trades} startingBalance={startingBalance} />

          {/* Hero KPIs */}
          <PipfolioHeroKPIs metrics={metrics} trades={trades} startingBalance={startingBalance} />
          {/* AI companion */}
          <CoachCompanion trades={trades} />

          {/* AI Insights Feed — Bloomberg-style live discoveries */}
          <AIInsightsFeed trades={trades} />



          {/* Trade Score + Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TradeScoreRadar metrics={metrics} />
            <TradingActivityHeatmap trades={trades} />
          </div>

          {/* KPI strip */}
          <PipfolioKPIStrip metrics={metrics} />

          {/* Equity Curve */}
          <InteractiveEquityCurve trades={trades} startingBalance={startingBalance} />

          {/* Command KPI Grid + heatmaps */}
          <CommandKPIGrid metrics={metrics} />
          <HeatmapSuite trades={trades} />

          {/* Legacy toggle */}
          <div className="pt-6 mt-6 border-t border-white/5">
            <button
              onClick={() => setShowLegacy(v => !v)}
              className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/40 hover:text-white/70 transition-colors"
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showLegacy ? "rotate-180" : ""}`} />
              {showLegacy ? "Hide" : "Show"} Legacy Dashboard
            </button>
            {showLegacy && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-6 space-y-6"
              >
                <KPIBlock
                  monthPnL={monthPnL}
                  winRate={metrics.winRate}
                  disciplineScore={10}
                  maxDrawdown={metrics.maxDrawdownPercent}
                />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <TodayFocusBlock />
                  <QuickActionsBlock />
                  <MindsetRulesBlock />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <DailyJournalSection />
                  <TradesSection />
                </div>
                <TradingCalendarSection />
                <AnalyticsSection />
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

const Dashboard = () => (
  <SidebarStateProvider>
    <DashboardContent />
  </SidebarStateProvider>
);

export default Dashboard;
