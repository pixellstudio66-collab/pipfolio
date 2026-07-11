import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { motion } from "framer-motion";
import { Brain, LayoutGrid, Calendar, Eye, Fingerprint, AlertTriangle, MessageCircle, Sparkles } from "lucide-react";
import { useState } from "react";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutGrid },
  { key: "behavior", label: "Behavioral Score", icon: Brain },
  { key: "weekly", label: "Weekly Summary", icon: Calendar },
  { key: "patterns", label: "Patterns", icon: Eye },
  { key: "dna", label: "Trade DNA", icon: Fingerprint },
  { key: "tilt", label: "Tilt Warning", icon: AlertTriangle },
  { key: "coach", label: "AI Coach", icon: MessageCircle },
] as const;

const AIIntelligenceContent = () => {
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";
  const [tab, setTab] = useState<typeof TABS[number]["key"]>("overview");

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center relative"
              style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.25), rgba(109,40,255,0.10))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 0 30px rgba(139,92,246,0.25)" }}>
              <Sparkles className="w-6 h-6 text-[#C4B5FD]" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 8px #10B981" }} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white/95">Pipfolio AI</h1>
              <p className="text-sm text-white/55">Deep behavioral analysis &amp; trading intelligence</p>
            </div>
          </motion.div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 pf-glass-card p-1.5">
            {TABS.map(t => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                    active ? "text-white" : "text-white/55 hover:text-white/80"
                  }`}
                  style={active ? {
                    background: "linear-gradient(135deg, rgba(139,92,246,0.35), rgba(109,40,255,0.15))",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 0 20px rgba(139,92,246,0.25)"
                  } : undefined}
                >
                  <Icon className="w-4 h-4" />
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Content placeholder */}
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="pf-glass-card p-8 min-h-[400px] flex flex-col items-center justify-center text-center"
          >
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.20), rgba(109,40,255,0.06))" }}>
              <Sparkles className="w-8 h-8 text-[#A78BFA]" />
            </div>
            <h2 className="text-xl font-bold text-white/95 mb-2">
              {TABS.find(t => t.key === tab)?.label} — Coming in Slice 2
            </h2>
            <p className="text-sm text-white/55 max-w-md">
              Behavioral engine, pattern detection, Trade DNA, tilt warnings, and the AI coach chat surface land in the next build.
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

const AIIntelligence = () => (
  <SidebarStateProvider>
    <AIIntelligenceContent />
  </SidebarStateProvider>
);

export default AIIntelligence;
