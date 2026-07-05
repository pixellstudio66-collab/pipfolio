import { useTrades } from "@/hooks/useTrades";
import { calculateAdvancedMetrics } from "@/utils/advancedMetrics";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { CommandKPIGrid } from "@/components/dashboard/CommandKPIGrid";
import { InteractiveEquityCurve } from "@/components/dashboard/InteractiveEquityCurve";
import { HeatmapSuite } from "@/components/dashboard/HeatmapSuite";
import { TodayFocusBlock } from "@/components/dashboard/TodayFocusBlock";
import { QuickActionsBlock } from "@/components/dashboard/QuickActionsBlock";
import { TradesSection } from "@/components/dashboard/TradesSection";
import { MindsetRulesBlock } from "@/components/dashboard/MindsetRulesBlock";
import { Skeleton } from "@/components/ui/skeleton";

const DashboardContent = () => {
  const { trades, isLoading } = useTrades();
  const { settings } = useRiskSettings();
  const { isCollapsed } = useSidebarState();
  const sidebarWidth = isCollapsed ? "64px" : "260px";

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

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-6 max-w-7xl mx-auto space-y-6">
          <CommandKPIGrid metrics={metrics} />
          <InteractiveEquityCurve trades={trades} startingBalance={startingBalance} />
          <HeatmapSuite trades={trades} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <TodayFocusBlock />
            <QuickActionsBlock />
            <MindsetRulesBlock />
          </div>
          <TradesSection />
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
