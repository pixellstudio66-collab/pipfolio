import { format } from "date-fns";
import { TrendingUp, Bell, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { Link } from "react-router-dom";

export const DashboardHeader = () => {
  const currentMonth = format(new Date(), "MMMM yyyy");
  
  return (
    <div className="border-b border-border/50 bg-card/30 backdrop-blur-sm">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Trading Lab OS</h1>
              <p className="text-sm text-muted-foreground">Trade Like a System. Think Like a Pro.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/50 rounded-md">
                <span className="text-muted-foreground">📅</span>
                <span className="font-medium">{currentMonth}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/50 rounded-md">
                <span className="text-muted-foreground">🎯</span>
                <span className="font-medium">Forex</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <ShaderSelector />
              <ThemeToggle />
              <Button variant="ghost" size="icon">
                <Bell className="w-4 h-4" />
              </Button>
              <Link to="/themes">
                <Button variant="ghost" size="icon">
                  <Settings className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
        
        {/* Trading Rule Reminder */}
        <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
          <p className="text-sm text-foreground/80 flex items-center gap-2">
            <span className="text-primary">💡</span>
            <span className="font-medium">Daily Reminder:</span>
            <span className="text-muted-foreground">Follow your system. Max 1% risk. No revenge trades.</span>
          </p>
        </div>
      </div>
    </div>
  );
};
