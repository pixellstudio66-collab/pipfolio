import { motion, AnimatePresence } from "framer-motion";
import { useSidebarState } from "@/hooks/useSidebarState";
import { 
  LayoutDashboard, 
  BookOpen, 
  Database, 
  FlaskConical, 
  History, 
  Calendar, 
  Camera, 
  Brain, 
  BarChart3, 
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  Activity,
  LineChart,
  FileUp,
  PieChart,
  Rocket,
  Library
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import pipfolioLogo from "@/assets/pipfolio-logo.png";

interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
  badge?: string;
}

export const NotionSidebar = () => {
  const { isCollapsed, toggle } = useSidebarState();
  const location = useLocation();
  const { signOut } = useAuth();

  const navItems: NavItem[] = [
    { icon: <LayoutDashboard className="w-4 h-4" />, label: "Dashboard", href: "/dashboard" },
    { icon: <BookOpen className="w-4 h-4" />, label: "Daily Journal", href: "/notes" },
    { icon: <Database className="w-4 h-4" />, label: "Trades Database", href: "/journal" },
    { icon: <FlaskConical className="w-4 h-4" />, label: "Strategy Lab", href: "/strategy-vault" },
    { icon: <History className="w-4 h-4" />, label: "Backtesting Vault", href: "/backtesting" },
    { icon: <Calendar className="w-4 h-4" />, label: "Trading Calendar", href: "/calendar" },
    { icon: <Camera className="w-4 h-4" />, label: "Screenshot Library", href: "/gallery" },
    { icon: <Brain className="w-4 h-4" />, label: "Market Intelligence", href: "/ai-insights", badge: "AI" },
    { icon: <Sparkles className="w-4 h-4" />, label: "Trading Rules", href: "/trading-rules" },
    { icon: <Activity className="w-4 h-4" />, label: "Market Screener", href: "/screener", badge: "LIVE" },
    { icon: <LineChart className="w-4 h-4" />, label: "Charts", href: "/charts", badge: "NEW" },
    { icon: <FileUp className="w-4 h-4" />, label: "Trade Importer", href: "/import", badge: "NEW" },
    { icon: <PieChart className="w-4 h-4" />, label: "Stats Center", href: "/stats", badge: "AI" },
    { icon: <Rocket className="w-4 h-4" />, label: "AI Expert Panel", href: "/ai-panel", badge: "NEW" },
    { icon: <Library className="w-4 h-4" />, label: "Strategy Library", href: "/strategy-library" },
    { icon: <BarChart3 className="w-4 h-4" />, label: "Analytics", href: "/goals" },
    { icon: <Settings className="w-4 h-4" />, label: "Settings", href: "/themes" },
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 64 : 256 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className="fixed left-0 top-0 h-screen z-50 flex flex-col notion-sidebar max-w-[64px] md:max-w-none"
    >
      {/* Logo Section */}
      <div className="p-4 border-b border-border/20">
        <div className="flex items-center justify-between h-10">
          <AnimatePresence mode="wait">
            {!isCollapsed ? (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-3"
              >
                <div className="relative">
                  <img src={pipfolioLogo} alt="Pipfolio" className="w-9 h-9 rounded-lg shadow-md" />
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-success rounded-full border-2 border-card" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-sm tracking-tight">Trading Lab OS</span>
                  <span className="text-[10px] text-muted-foreground">Professional Trading</span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="w-full flex justify-center"
              >
                <div className="relative">
                  <img src={pipfolioLogo} alt="Pipfolio" className="w-9 h-9 rounded-lg shadow-md" />
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-success rounded-full border-2 border-card" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 overflow-y-auto">
        <div className="space-y-1">
          {navItems.map((item, index) => {
            const isActive = location.pathname === item.href;
            
            return (
              <Link key={item.href} to={item.href}>
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 cursor-pointer group ${
                    isActive
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                  }`}
                >
                  {/* Active indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary rounded-r-full"
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  )}
                  
                  <span className={`flex-shrink-0 transition-transform duration-200 ${
                    isActive ? "text-primary scale-110" : "group-hover:scale-105"
                  }`}>
                    {item.icon}
                  </span>
                  
                  <AnimatePresence mode="wait">
                    {!isCollapsed && (
                      <motion.div
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.15 }}
                        className="hidden md:flex items-center justify-between flex-1 overflow-hidden"
                      >
                        <span className="text-sm font-medium whitespace-nowrap">
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-primary/20 text-primary">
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
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-border/20">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut()}
          className={`w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg h-10 ${
            isCollapsed ? "px-0 justify-center" : "px-3"
          }`}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <AnimatePresence mode="wait">
            {!isCollapsed && (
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

      {/* Collapse Toggle */}
      <Button
        variant="outline"
        size="icon"
        onClick={toggle}
        className="absolute -right-3 top-20 h-6 w-6 rounded-full border border-border/50 bg-card shadow-lg hover:bg-muted transition-all duration-200"
      >
        <motion.div
          animate={{ rotate: isCollapsed ? 0 : 180 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronRight className="w-3 h-3" />
        </motion.div>
      </Button>
    </motion.aside>
  );
};
