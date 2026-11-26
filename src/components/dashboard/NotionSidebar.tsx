import { motion, AnimatePresence } from "framer-motion";
import { useSidebarState } from "@/hooks/useSidebarState";
import {
  LayoutDashboard,
  LineChart,
  PieChart,
  Calendar,
  Database,
  PlusSquare,
  FileUp,
  Camera,
  Sparkles,
  Brain,
  Activity,
  CandlestickChart,
  FlaskConical,
  History,
  BookOpen,
  Target,
  Rocket,
  ShieldAlert,
  Settings,
  ChevronRight,
  LogOut,
  Trophy,
  Link2,
  Dna,
  UserRound,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { pipfolioLogo } from "@/lib/brand";

type NavItem = {
  icon: React.ReactNode;
  label: string;
  href: string;
  badge?: string;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      { icon: <LayoutDashboard className="w-4 h-4" />, label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Analytics",
    items: [
      { icon: <LineChart className="w-4 h-4" />, label: "Performance", href: "/analytics" },
      { icon: <PieChart className="w-4 h-4" />, label: "Stats Center", href: "/stats" },
      { icon: <FileUp className="w-4 h-4" />, label: "Advanced Reports", href: "/import" },
      { icon: <Calendar className="w-4 h-4" />, label: "Day View", href: "/calendar" },
    ],
  },
  {
    title: "Execution",
    items: [
      { icon: <FlaskConical className="w-4 h-4" />, label: "Strategies", href: "/strategy-vault" },
      { icon: <History className="w-4 h-4" />, label: "Trade Replay", href: "/backtesting" },
      { icon: <CandlestickChart className="w-4 h-4" />, label: "Web Terminal", href: "/charts", badge: "LIVE" },
      { icon: <Database className="w-4 h-4" />, label: "Trades", href: "/journal" },
      { icon: <Camera className="w-4 h-4" />, label: "Journal D&E", href: "/journal-de", badge: "NEW" },
      { icon: <BookOpen className="w-4 h-4" />, label: "Journal", href: "/notes" },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { icon: <Sparkles className="w-4 h-4" />, label: "Pipfolio 3.0", href: "/ai-hub", badge: "3.0" },
      { icon: <Sparkles className="w-4 h-4" />, label: "AI Intelligence", href: "/ai-intelligence", badge: "AI" },
      { icon: <Trophy className="w-4 h-4" />, label: "Setup Finder", href: "/setup-finder", badge: "AI" },
      { icon: <Brain className="w-4 h-4" />, label: "Behavioral Engine", href: "/behavioral", badge: "NEW" },
      { icon: <Activity className="w-4 h-4" />, label: "Performance Lab", href: "/performance-lab", badge: "NEW" },
      { icon: <Rocket className="w-4 h-4" />, label: "Progress Tracker", href: "/progress", badge: "NEW" },
      { icon: <Dna className="w-4 h-4" />, label: "Trade DNA", href: "/trade-dna", badge: "NEW" },
      { icon: <Trophy className="w-4 h-4" />, label: "Leaderboard", href: "/leaderboard", badge: "NEW" },
      { icon: <Activity className="w-4 h-4" />, label: "Market Screener", href: "/screener" },
      { icon: <Brain className="w-4 h-4" />, label: "AI Expert Panel", href: "/ai-panel" },
    ],
  },
  {
    title: "Account",
    items: [
      { icon: <UserRound className="w-4 h-4" />, label: "Profile", href: "/profile" },
      { icon: <Link2 className="w-4 h-4" />, label: "Broker Hub", href: "/broker-hub" },
      { icon: <Target className="w-4 h-4" />, label: "Goals", href: "/goals" },
      { icon: <PlusSquare className="w-4 h-4" />, label: "Log Trade", href: "/journal/new" },
      { icon: <Camera className="w-4 h-4" />, label: "Gallery", href: "/gallery" },
      { icon: <ShieldAlert className="w-4 h-4" />, label: "Risk Command", href: "/risk-command" },
      { icon: <Settings className="w-4 h-4" />, label: "Settings", href: "/themes" },
    ],
  },
];

export const NotionSidebar = () => {
  const { isCollapsed, toggle, isMobile, mobileOpen, setMobileOpen } = useSidebarState();
  const location = useLocation();
  const { signOut } = useAuth();

  // On mobile: labels always shown when drawer is open (never icon-only)
  const collapsed = isMobile ? false : isCollapsed;
  const width = isMobile ? 280 : collapsed ? 64 : 260;

  return (
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {isMobile && mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{
          width,
          x: isMobile && !mobileOpen ? -width - 20 : 0,
        }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className="fixed left-0 top-0 h-screen z-50 flex flex-col notion-sidebar"
      >
      {/* Brand */}
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center justify-between h-10">
          <AnimatePresence mode="wait">
            {!collapsed ? (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-3"
              >
                <div className="relative">
                  <img src={pipfolioLogo} alt="Pipfolio" className="w-9 h-9 rounded-lg shadow-[0_0_20px_rgba(139,92,246,0.5)]" />
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0A0A12]" style={{ background: "#10B981", boxShadow: "0 0 8px #10B981" }} />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="font-bold text-base tracking-tight pf-gradient-text">Pipfolio</span>
                  <span className="text-[10px] text-white/50 tracking-wide">Trading Performance OS</span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="w-full flex justify-center"
              >
                <img src={pipfolioLogo} alt="Pipfolio" className="w-9 h-9 rounded-lg shadow-[0_0_18px_rgba(168,85,247,0.45)]" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-2 px-2 overflow-y-auto obsidian-scroll">
        {SECTIONS.map((section, sIdx) => (
          <div key={section.title} className="mb-1">
            {!collapsed && (
              <div className="obsidian-section-label">{section.title}</div>
            )}
            {collapsed && sIdx > 0 && (
              <div className="mx-2 my-2 h-px bg-white/5" />
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <Link key={item.href} to={item.href} onClick={() => isMobile && setMobileOpen(false)}>
                    <motion.div
                      whileHover={{ x: collapsed ? 0 : 2 }}
                      transition={{ duration: 0.15 }}
                      className={`relative flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer group transition-colors duration-200 ${
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      style={
                        isActive
                          ? {
                              background:
                                "linear-gradient(135deg, rgba(109,40,255,0.22), rgba(168,85,247,0.10))",
                              boxShadow:
                                "inset 0 1px 0 rgba(255,255,255,0.06), 0 0 18px rgba(139,92,246,0.18)",
                            }
                          : undefined
                      }
                    >
                      {isActive && (
                        <motion.div
                          layoutId="obsidian-active"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full"
                          style={{ background: "linear-gradient(180deg,#A855F7,#6D28FF)", boxShadow: "0 0 10px #A855F7" }}
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                      )}
                      <span
                        className={`flex-shrink-0 transition-transform duration-200 ${
                          isActive ? "scale-110" : "group-hover:scale-105"
                        }`}
                        style={isActive ? { color: "#C4B5FD" } : undefined}
                      >
                        {item.icon}
                      </span>
                      <AnimatePresence mode="wait">
                        {!collapsed && (
                          <motion.div
                            initial={{ opacity: 0, width: 0 }}
                            animate={{ opacity: 1, width: "auto" }}
                            exit={{ opacity: 0, width: 0 }}
                            transition={{ duration: 0.15 }}
                            className="flex items-center justify-between flex-1 overflow-hidden"
                          >
                            <span className="text-[13px] font-medium whitespace-nowrap">
                              {item.label}
                            </span>
                            {item.badge && (
                              <span
                                className="px-1.5 py-0.5 text-[9px] font-bold rounded-md"
                                style={{
                                  background:
                                    item.badge === "LIVE"
                                      ? "rgba(0,255,153,0.15)"
                                      : "rgba(168,85,247,0.20)",
                                  color:
                                    item.badge === "LIVE" ? "#00FF99" : "#C4B5FD",
                                  border:
                                    item.badge === "LIVE"
                                      ? "1px solid rgba(0,255,153,0.35)"
                                      : "1px solid rgba(168,85,247,0.35)",
                                }}
                              >
                                {item.badge}
                              </span>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut()}
          className={`w-full justify-start gap-3 text-muted-foreground hover:text-[#FF4D6D] hover:bg-[#FF4D6D]/10 rounded-lg h-10 ${
            collapsed ? "px-0 justify-center" : "px-3"
          }`}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <AnimatePresence mode="wait">
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="text-sm font-medium"
              >
                Sign Out
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </div>

      {/* Collapse Toggle (desktop only) */}
      {!isMobile && (
        <Button
          variant="outline"
          size="icon"
          onClick={toggle}
          className="absolute -right-3 top-20 h-6 w-6 rounded-full border border-white/10 bg-[#111827] shadow-lg hover:bg-[#1a1f36] transition-all duration-200"
        >
          <motion.div
            animate={{ rotate: isCollapsed ? 0 : 180 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronRight className="w-3 h-3 text-[#C4B5FD]" />
          </motion.div>
        </Button>
      )}
      </motion.aside>
    </>
  );
};
