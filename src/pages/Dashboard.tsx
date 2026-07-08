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
import { Skeleton } from "@/components/ui/skeleton";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

const DashboardContent = () => {
  const { trades, isLoading } = useTrades();
  const { settings } = useRiskSettings();
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";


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

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          {/* ============ OLD DASHBOARD ============ */}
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

          {/* ============ NEW COMMAND DASHBOARD ============ */}
          <div className="pt-8 mt-8 border-t border-white/10">
            <div className="mb-4">
              <h2 className="text-2xl font-bold obsidian-gradient-text">Command Center</h2>
              <p className="text-sm text-muted-foreground mt-1">Institutional-grade performance metrics</p>
            </div>
            <div className="space-y-6">
              <CommandKPIGrid metrics={metrics} />
              <InteractiveEquityCurve trades={trades} startingBalance={startingBalance} />
              <HeatmapSuite trades={trades} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const Dashboard = () => {
  return (
    <SidebarStateProvider>
      <DashboardContent />
    </SidebarStateProvider>
  );
};

export default Dashboard;
