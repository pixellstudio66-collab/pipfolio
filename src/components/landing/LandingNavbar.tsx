import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { Link } from "react-router-dom";
import { 
  LayoutDashboard, 
  BookOpen, 
  Database, 
  FlaskConical, 
  TrendingUp, 
  Calendar, 
  Image, 
  Brain, 
  BarChart3, 
  Settings,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";
import pipfolioLogo from "@/assets/pipfolio-logo.png";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: BookOpen, label: "Daily Journal", href: "/journal" },
  { icon: Database, label: "Trades Database", href: "/journal" },
  { icon: FlaskConical, label: "Strategy Lab", href: "/strategy-vault" },
  { icon: TrendingUp, label: "Backtesting Vault", href: "/backtesting" },
  { icon: Calendar, label: "Trading Calendar", href: "/calendar" },
  { icon: Image, label: "Screenshot Library", href: "/gallery" },
  { icon: Brain, label: "Market Intelligence", href: "/ai-insights" },
  { icon: BarChart3, label: "Analytics", href: "/dashboard" },
  { icon: Settings, label: "Settings", href: "/themes" },
];

export const LandingNavbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {/* Desktop Sidebar Preview */}
      <div className="hidden lg:flex fixed left-0 top-0 bottom-0 w-16 bg-card/80 backdrop-blur-xl border-r border-border/50 flex-col items-center py-6 z-50 group hover:w-64 transition-all duration-300">
        <div className="mb-8">
          <img src={pipfolioLogo} alt="Pipfolio" className="w-10 h-10 rounded-lg" />
        </div>
        
        <nav className="flex-1 w-full px-2 space-y-1 overflow-hidden">
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-all duration-200 group/item"
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className="text-sm font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                {item.label}
              </span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Top Bar */}
      <header className="fixed top-0 left-0 lg:left-16 right-0 h-14 bg-card/60 backdrop-blur-xl border-b border-border/50 z-40 flex items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-muted/50 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          {/* Live Market Ticker */}
          <div className="hidden md:flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50">
              <span className="text-muted-foreground">BTC</span>
              <span className="text-success font-mono">$67,234</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50">
              <span className="text-muted-foreground">ETH</span>
              <span className="text-success font-mono">$3,456</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50">
              <span className="text-muted-foreground">EURUSD</span>
              <span className="text-destructive font-mono">1.0823</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50">
              <span className="text-muted-foreground">GOLD</span>
              <span className="text-success font-mono">$2,345</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ShaderSelector />
          <ThemeToggle />
          <Link to="/auth">
            <Button variant="ghost" size="sm">Sign In</Button>
          </Link>
          <Link to="/auth">
            <Button size="sm" className="bg-primary hover:bg-primary/90">Get Started</Button>
          </Link>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-background/95 backdrop-blur-xl pt-14">
          <nav className="p-4 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-all"
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
};
