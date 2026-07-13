import { format } from "date-fns";
import { TrendingUp, Bell, Settings, Zap, Command, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { useSidebarState } from "@/hooks/useSidebarState";

import { Link } from "react-router-dom";

export const DashboardHeader = () => {
  const currentDate = format(new Date(), "EEEE, MMMM d");
  const { toggleMobile, isMobile } = useSidebarState();

  // Trigger command palette
  const openCommandPalette = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      metaKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  return (
    <div className="sticky top-0 z-40 border-b border-border/30 bg-background/80 backdrop-blur-xl">
      <div className="px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Title & Branding */}
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink min-w-0">
            {isMobile && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleMobile}
                className="flex-shrink-0 hover:bg-muted/50"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </Button>
            )}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="p-2 sm:p-2.5 rounded-xl border flex-shrink-0"
                style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.25), rgba(109,40,255,0.08))", borderColor: "rgba(139,92,246,0.28)" }}>
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-[#A78BFA]" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold tracking-tight truncate pf-gradient-text">Pipfolio</h1>
                <p className="text-xs text-white/50 hidden sm:block">Trade Like a System. Think Like a Pro.</p>
              </div>
            </div>
          </div>

          
          
          {/* Right: Context Pills & Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Command Palette Trigger */}
            <button
              onClick={openCommandPalette}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-muted/40 hover:bg-muted/60 rounded-lg border border-border/30 transition-colors"
            >
              <Command className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Search...</span>
              <kbd className="notion-kbd ml-2">⌘K</kbd>
            </button>
            
            {/* Context Pills - Hidden on smaller screens */}
            <div className="hidden lg:flex items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/40 rounded-lg border border-border/30">
                <span className="text-xs text-muted-foreground">📅</span>
                <span className="text-xs font-medium">{currentDate}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-lg border border-primary/20">
                <Zap className="w-3 h-3 text-primary" />
                <span className="text-xs font-medium text-primary">Execution</span>
              </div>
            </div>
            
            {/* Actions */}
            <ShaderSelector />
            <ThemeToggle />
            <Button variant="ghost" size="icon" className="relative hover:bg-muted/50">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full" />
            </Button>
            <Link to="/themes">
              <Button variant="ghost" size="icon" className="hover:bg-muted/50">
                <Settings className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
        
        {/* Trading Rule Reminder - Premium Style */}
        <div className="mt-4 p-3.5 bg-gradient-to-r from-primary/8 via-primary/5 to-transparent border border-primary/15 rounded-xl">
          <div className="flex items-start gap-3 text-sm">
            <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-primary/15 flex-shrink-0 mt-0.5">
              <span className="text-primary text-sm">💡</span>
            </span>
            <p className="min-w-0 leading-snug">
              <span className="font-semibold text-foreground/90">Daily Reminder: </span>
              <span className="text-muted-foreground">Follow your system. Max 1% risk. No revenge trades.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
