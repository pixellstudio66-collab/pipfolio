import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { motion } from "framer-motion";
import { Trophy, Target, Zap } from "lucide-react";

const ProgressTrackerContent = () => {
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-2xl sm:text-3xl font-bold text-white/95">Progress Tracker</h1>
            <p className="text-sm text-white/55">Level up your trading — XP, badges, missions</p>
          </motion.div>

          <div className="pf-glass-card p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "linear-gradient(135deg, rgba(245,158,11,0.25), rgba(217,119,6,0.08))" }}>
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
            <h2 className="text-xl font-bold text-white/95 mb-2">Coming in Slice 3</h2>
            <p className="text-sm text-white/55 max-w-md">
              XP system, 24 badges, weekly missions, habit tracker and consistency streaks.
            </p>
            <div className="flex gap-3 mt-6">
              <span className="flex items-center gap-1.5 text-xs text-white/55"><Target className="w-3.5 h-3.5" /> Missions</span>
              <span className="flex items-center gap-1.5 text-xs text-white/55"><Trophy className="w-3.5 h-3.5" /> Badges</span>
              <span className="flex items-center gap-1.5 text-xs text-white/55"><Zap className="w-3.5 h-3.5" /> XP System</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const ProgressTracker = () => (
  <SidebarStateProvider>
    <ProgressTrackerContent />
  </SidebarStateProvider>
);

export default ProgressTracker;
