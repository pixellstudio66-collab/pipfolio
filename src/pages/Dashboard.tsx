import { useTrades } from "@/hooks/useTrades";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  BarChart3,
  Target,
  Award,
  ArrowRight,
  Calendar,
  BookOpen,
  ExternalLink,
  Trophy
} from "lucide-react";
import { calculatePortfolioMetrics, calculateTradeMetrics } from "@/utils/tradeCalculations";
import { EquityCurveChart } from "@/components/charts/EquityCurveChart";
import { PerformanceBreakdown } from "@/components/charts/PerformanceBreakdown";
import { SessionHeatmap } from "@/components/charts/SessionHeatmap";
import { WinLossDistribution } from "@/components/charts/WinLossDistribution";
import { MotivationalQuote } from "@/components/MotivationalQuote";
import { MotivationalCarGallery } from "@/components/MotivationalCarGallery";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import lucerraLogo from "@/assets/lucerra-logo.png";

const Dashboard = () => {
  const { signOut } = useAuth();
  const { trades, isLoading } = useTrades();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const metrics = calculatePortfolioMetrics(trades);
  
  // Calculate equity curve data
  const equityData = trades
    .filter(t => t.exit_price !== null)
    .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime())
    .reduce((acc, trade) => {
      const tradeMetrics = calculateTradeMetrics(trade);
      const lastBalance = acc.length > 0 ? acc[acc.length - 1].balance : 0;
      acc.push({
        date: trade.entry_date,
        balance: lastBalance + tradeMetrics.pnlNet,
        pnl: tradeMetrics.pnlNet,
      });
      return acc;
    }, [] as { date: string; balance: number; pnl: number }[]);

  return (
    <div className="min-h-screen bg-background/80">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-3">
                <img src={lucerraLogo} alt="Lucerra Lab" className="h-10 w-auto rounded" />
                <h1 className="text-2xl font-bold">Lucerra Lab</h1>
              </div>
              <nav className="hidden md:flex gap-6">
                <Link to="/dashboard" className="text-primary font-medium">Dashboard</Link>
                <Link to="/journal" className="text-muted-foreground hover:text-foreground transition-colors">Trades</Link>
                <Link to="/calendar" className="text-muted-foreground hover:text-foreground transition-colors">Calendar</Link>
                <Link to="/goals" className="text-muted-foreground hover:text-foreground transition-colors">Goals</Link>
                <Link to="/risk" className="text-muted-foreground hover:text-foreground transition-colors">Risk</Link>
                <Link to="/ai-insights" className="text-muted-foreground hover:text-foreground transition-colors">AI Insights</Link>
                <Link to="/backtesting" className="text-muted-foreground hover:text-foreground transition-colors">Backtesting</Link>
                <Link to="/strategy-vault" className="text-muted-foreground hover:text-foreground transition-colors">Strategy Vault</Link>
                <Link to="/gallery" className="text-muted-foreground hover:text-foreground transition-colors">Gallery</Link>
                <Link to="/notes" className="text-muted-foreground hover:text-foreground transition-colors">Notes</Link>
                <Link to="/cars" className="text-muted-foreground hover:text-foreground transition-colors">Cars</Link>
                <Link to="/themes" className="text-muted-foreground hover:text-foreground transition-colors">Themes</Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <ShaderSelector />
              <ThemeToggle />
              <Button variant="outline" onClick={signOut}>Sign Out</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <MotivationalQuote />
        
        {/* Motivational Car Gallery */}
        <div className="my-8">
          <MotivationalCarGallery />
        </div>

        {/* 20 Pips Challenge */}
        <Card className="p-8 mb-8 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border-primary/20 relative overflow-hidden">
          <div className="absolute inset-0 bg-grid-white/5 [mask-image:radial-gradient(white,transparent_85%)]" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/20 rounded-full">
                <Trophy className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-foreground mb-1">20 Pips Challenge</h3>
                <p className="text-muted-foreground">Take your trading to the next level with our exclusive challenge</p>
              </div>
            </div>
            <a 
              href="https://millionairetrader.lovable.app/" 
              target="_blank" 
              rel="noopener noreferrer"
            >
              <Button variant="premium" size="lg" className="gap-2">
                Enter Challenge <ExternalLink className="w-4 h-4" />
              </Button>
            </a>
          </div>
        </Card>
        
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 mt-6">
          <Card className="p-6 bg-gradient-premium border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total P&L</p>
                <p className={`text-2xl font-bold ${metrics.totalPnL >= 0 ? 'text-success' : 'text-destructive'}`}>
                  ${metrics.totalPnL.toFixed(2)}
                </p>
              </div>
              <DollarSign className={`w-8 h-8 ${metrics.totalPnL >= 0 ? 'text-success' : 'text-destructive'}`} />
            </div>
          </Card>

          <Card className="p-6 bg-gradient-premium border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Win Rate</p>
                <p className="text-2xl font-bold text-foreground">{metrics.winRate.toFixed(1)}%</p>
              </div>
              <Target className="w-8 h-8 text-primary" />
            </div>
          </Card>

          <Card className="p-6 bg-gradient-premium border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Profit Factor</p>
                <p className="text-2xl font-bold text-foreground">
                  {metrics.profitFactor === Infinity ? '∞' : metrics.profitFactor.toFixed(2)}
                </p>
              </div>
              <BarChart3 className="w-8 h-8 text-accent" />
            </div>
          </Card>

          <Card className="p-6 bg-gradient-premium border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Avg RR</p>
                <p className="text-2xl font-bold text-foreground">{metrics.avgRR.toFixed(2)}</p>
              </div>
              <Award className="w-8 h-8 text-primary" />
            </div>
          </Card>
        </div>

        {/* Detailed Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="p-6 border-border">
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Trade Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Total Trades</span>
                <span className="font-medium">{metrics.totalTrades}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Winning</span>
                <span className="font-medium text-success flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" /> {metrics.winningTrades}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Losing</span>
                <span className="font-medium text-destructive flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" /> {metrics.losingTrades}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-border">
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Average Results</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Avg Win</span>
                <span className="font-medium text-success">${metrics.avgWin.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Avg Loss</span>
                <span className="font-medium text-destructive">${metrics.avgLoss.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Expectancy</span>
                <span className="font-medium">${metrics.expectancy.toFixed(2)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-border">
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Best & Worst</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Largest Win</span>
                <span className="font-medium text-success">${metrics.largestWin.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Largest Loss</span>
                <span className="font-medium text-destructive">${metrics.largestLoss.toFixed(2)}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="space-y-8">
          <EquityCurveChart data={equityData} />
          <PerformanceBreakdown trades={trades} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <SessionHeatmap trades={trades} />
            <WinLossDistribution trades={trades} />
          </div>
        </div>

        {/* Quick Action */}
        <div className="mt-8 text-center">
          <Link to="/journal/new">
            <Button variant="premium" size="lg" className="gap-2">
              Add New Trade <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
