import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { motion } from "framer-motion";
import { Link2 } from "lucide-react";
import { Link } from "react-router-dom";

const BROKERS = ["MetaTrader 4", "MetaTrader 5", "cTrader", "DXTrade", "TradeLocker", "NinjaTrader", "TradeStation"];

const BrokerHubContent = () => {
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white/95">Broker Hub</h1>
              <p className="text-sm text-white/55">Connect and sync your trading accounts</p>
            </div>
            <Link to="/import" className="pf-glass-card px-4 py-2 text-sm font-medium text-white/90 hover:text-white transition-colors">
              CSV Import
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {BROKERS.map((b, i) => (
              <motion.div
                key={b}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                whileHover={{ y: -3 }}
                className="pf-glass-card p-5 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                  style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.20), rgba(109,40,255,0.06))" }}>
                  <Link2 className="w-5 h-5 text-[#A78BFA]" />
                </div>
                <h3 className="font-semibold text-white/95">{b}</h3>
                <p className="text-xs text-white/50 mt-1">Connect via MetaAPI · live sync</p>
                <div className="text-[10px] text-amber-400/80 mt-3 uppercase tracking-widest">Coming soon</div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

const BrokerHub = () => (
  <SidebarStateProvider>
    <BrokerHubContent />
  </SidebarStateProvider>
);

export default BrokerHub;
