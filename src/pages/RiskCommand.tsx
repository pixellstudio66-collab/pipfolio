import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { PositionSizer } from "@/components/risk/PositionSizer";
import { RRCalculator } from "@/components/risk/RRCalculator";
import { MonteCarloSim } from "@/components/risk/MonteCarloSim";
import { PropFirmTracker } from "@/components/risk/PropFirmTracker";
import { ShieldAlert } from "lucide-react";

const Inner = () => {
  const { isCollapsed } = useSidebarState();
  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: isCollapsed ? 64 : 260 }} className="transition-all duration-300 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#6D28FF] to-[#A855F7] shadow-[0_0_25px_rgba(168,85,247,0.5)]">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold obsidian-gradient-text">Risk Command Center</h1>
              <p className="text-sm text-muted-foreground">Prop firm tracking · position sizing · Monte Carlo stress tests</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <PositionSizer />
            <RRCalculator />
          </div>
          <div className="mb-4">
            <PropFirmTracker />
          </div>
          <MonteCarloSim />
        </div>
      </main>
    </div>
  );
};

export default function RiskCommand() {
  return <SidebarStateProvider><Inner /></SidebarStateProvider>;
}
