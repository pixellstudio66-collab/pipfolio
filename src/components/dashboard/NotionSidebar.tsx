import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  LogOut
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import lucerraLogo from "@/assets/lucerra-logo.png";

interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
}

export const NotionSidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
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
    { icon: <Brain className="w-4 h-4" />, label: "Market Intelligence", href: "/ai-insights" },
    { icon: <BarChart3 className="w-4 h-4" />, label: "Analytics", href: "/goals" },
    { icon: <Settings className="w-4 h-4" />, label: "Settings", href: "/themes" },
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 60 : 240 }}
      transition={{ duration: 0.2 }}
      className="fixed left-0 top-0 h-screen bg-card/80 backdrop-blur-md border-r border-border/50 z-50 flex flex-col"
    >
      {/* Logo Section */}
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        <AnimatePresence mode="wait">
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <img src={lucerraLogo} alt="Lucerra" className="w-8 h-8 rounded" />
              <span className="font-bold text-sm">Lucerra Lab</span>
            </motion.div>
          )}
        </AnimatePresence>
        {isCollapsed && (
          <img src={lucerraLogo} alt="Lucerra" className="w-8 h-8 rounded mx-auto" />
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 overflow-y-auto">
        <div className="space-y-1">
          {navItems.map((item, index) => {
            const isActive = location.pathname === item.href;
            
            return (
              <Link key={item.href} to={item.href}>
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all cursor-pointer group ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  <span className={`flex-shrink-0 ${isActive ? "text-primary" : ""}`}>
                    {item.icon}
                  </span>
                  <AnimatePresence mode="wait">
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-sm font-medium whitespace-nowrap"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute left-0 w-1 h-6 bg-primary rounded-r-full"
                    />
                  )}
                </motion.div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-2 border-t border-border/50">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut()}
          className={`w-full justify-start gap-3 text-muted-foreground hover:text-destructive ${
            isCollapsed ? "px-3" : ""
          }`}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm"
              >
                Sign Out
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </div>

      {/* Collapse Toggle */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-20 h-6 w-6 rounded-full border border-border bg-background shadow-sm"
      >
        {isCollapsed ? (
          <ChevronRight className="w-3 h-3" />
        ) : (
          <ChevronLeft className="w-3 h-3" />
        )}
      </Button>
    </motion.aside>
  );
};
