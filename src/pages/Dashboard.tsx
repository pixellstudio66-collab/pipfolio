import { useTrades } from "@/hooks/useTrades";
import { calculatePortfolioMetrics, calculateTradeMetrics } from "@/utils/tradeCalculations";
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
import { Skeleton } from "@/components/ui/skeleton";
import { startOfMonth, endOfMonth, isWithinInterval } from "date-fns";

const DashboardContent = () => {
  const { trades, isLoading } = useTrades();
  const { isCollapsed } = useSidebarState();

  const sidebarWidth = isCollapsed ? "64px" : "256px";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex">
        <div style={{ width: sidebarWidth }} className="bg-card/80 border-r border-border/50 shrink-0" />
        <div className="flex-1 p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <Skeleton className="h-24 w-full" />
            <div className="grid grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-28 w-full" />
              ))}
            </div>
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-60 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const metrics = calculatePortfolioMetrics(trades);

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  
  const monthPnL = trades
    .filter(t => {
      const tradeDate = new Date(t.entry_date);
      return isWithinInterval(tradeDate, { start: monthStart, end: monthEnd }) && t.exit_price !== null;
    })
    .reduce((sum, trade) => {
      const tradeMetrics = calculateTradeMetrics(trade);
      return sum + tradeMetrics.pnlNet;
    }, 0);

  let maxDrawdown = 0;
  let peak = 0;
  let balance = 0;
  
  trades
    .filter(t => t.exit_price !== null)
    .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime())
    .forEach(trade => {
      const tradeMetrics = calculateTradeMetrics(trade);
      balance += tradeMetrics.pnlNet;
      if (balance > peak) peak = balance;
      const drawdown = peak > 0 ? ((peak - balance) / peak) * 100 : 0;
      if (drawdown > maxDrawdown) maxDrawdown = drawdown;
    });

  const gradedTrades = trades.filter(t => t.trade_grade);
  const goodGrades = gradedTrades.filter(t => 
    t.trade_grade === "A+" || t.trade_grade === "A" || t.trade_grade === "B"
  ).length;
  const disciplineScore = gradedTrades.length > 0 
    ? Math.round((goodGrades / gradedTrades.length) * 10)
    : 7;

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-6 max-w-7xl mx-auto">
          {/* ... keep existing code (KPI, focus, actions, sections) */}
          <section className="mb-6">
            <KPIBlock
              monthPnL={monthPnL}
              winRate={metrics.winRate}
              disciplineScore={disciplineScore}
              maxDrawdown={maxDrawdown}
            />
          </section>
          <div className="notion-divider" />
          <section className="mb-6">
            <TodayFocusBlock />
          </section>
          <section className="mb-6">
            <QuickActionsBlock />
          </section>
          <div className="notion-divider" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="space-y-6">
              <DailyJournalSection />
              <TradingCalendarSection />
            </div>
            <div className="space-y-6">
              <TradesSection />
              <MindsetRulesBlock />
            </div>
          </div>
          <div className="notion-divider" />
          <section>
            <AnalyticsSection />
          </section>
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
