import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { useTrades } from "@/hooks/useTrades";
import { calculatePortfolioMetrics, calculateTradeMetrics } from "@/utils/tradeCalculations";
import { ArrowLeft, BarChart3, TrendingUp, Target, Activity, PieChart, Download, LineChart as LineChartIcon } from "lucide-react";

// Charts
import { InstrumentRadialChart } from "@/components/charts/InstrumentRadialChart";
import { TotalPipsGauge } from "@/components/charts/TotalPipsGauge";
import { CumulativeTradesChart } from "@/components/charts/CumulativeTradesChart";
import { WinRateByMonth } from "@/components/charts/WinRateByMonth";
import { ExecutionRateByMonth } from "@/components/charts/ExecutionRateByMonth";
import { TradesPerMonth } from "@/components/charts/TradesPerMonth";
import { MistakeStats } from "@/components/charts/MistakeStats";
import { ExecutedTradesTimeline } from "@/components/charts/ExecutedTradesTimeline";
import { WinRateByStrategy } from "@/components/charts/WinRateByStrategy";
import { WinRateByInstrument } from "@/components/charts/WinRateByInstrument";
import { WinLossDistribution } from "@/components/charts/WinLossDistribution";
import { PerformanceBreakdown } from "@/components/charts/PerformanceBreakdown";
import { EquityCurveChart } from "@/components/charts/EquityCurveChart";
import { SessionHeatmap } from "@/components/charts/SessionHeatmap";
import { RadialGaugeChart } from "@/components/charts/RadialGaugeChart";
import { InstrumentDetailView } from "@/components/charts/InstrumentDetailView";
import { LiveChartsPanel } from "@/components/charts/LiveChartsPanel";
import { RateBySetup } from "@/components/charts/RateBySetup";
import { RateByConfluence } from "@/components/charts/RateByConfluence";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdvancedAnalytics() {
  const { trades, isLoading } = useTrades();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background/80 p-8">
        <Skeleton className="h-16 w-full mb-6" />
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-56" />)}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const metrics = calculatePortfolioMetrics(trades);
  const closedTrades = trades.filter(t => t.exit_price !== null);

  // Calculate total pips (simplified: sum of PnL as pips proxy)
  const totalPips = closedTrades.reduce((sum, t) => {
    const m = calculateTradeMetrics(t);
    return sum + m.pnlNet;
  }, 0);

  // Execution rate
  const gradedTrades = closedTrades.filter(t => t.trade_grade);
  const executionRate = closedTrades.length > 0 ? (gradedTrades.length / closedTrades.length) * 100 : 0;
  const missRate = 100 - executionRate;
  const lossRate = closedTrades.length > 0 ? (metrics.losingTrades / closedTrades.length) * 100 : 0;

  // Equity curve data
  const equityData = closedTrades
    .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime())
    .reduce((acc, trade) => {
      const m = calculateTradeMetrics(trade);
      const lastBalance = acc.length > 0 ? acc[acc.length - 1].balance : 0;
      acc.push({ date: trade.entry_date, balance: lastBalance + m.pnlNet, pnl: m.pnlNet });
      return acc;
    }, [] as { date: string; balance: number; pnl: number }[]);

  return (
    <div className="min-h-screen bg-background/80">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <BarChart3 className="h-5 w-5 text-primary" />
              <h1 className="text-lg font-bold">Advanced Analytics</h1>
              <span className="text-xs text-muted-foreground bg-muted/30 px-2 py-0.5 rounded">{closedTrades.length} trades</span>
            </div>
            <div className="flex gap-2">
              <ShaderSelector />
              <ThemeToggle />
              <Link to="/dashboard"><Button variant="outline" size="sm">Dashboard</Button></Link>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-[1400px]">
        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
          {[
            { label: "Total Trades", value: metrics.totalTrades.toString(), color: "text-foreground" },
            { label: "Win Rate", value: `${metrics.winRate.toFixed(1)}%`, color: metrics.winRate >= 50 ? "text-success" : "text-destructive" },
            { label: "Profit Factor", value: metrics.profitFactor === Infinity ? "∞" : metrics.profitFactor.toFixed(2), color: metrics.profitFactor >= 1 ? "text-success" : "text-destructive" },
            { label: "Avg R:R", value: metrics.avgRR.toFixed(2), color: "text-primary" },
            { label: "Expectancy", value: `$${metrics.expectancy.toFixed(2)}`, color: metrics.expectancy > 0 ? "text-success" : "text-destructive" },
            { label: "Total P&L", value: `$${metrics.totalPnL.toFixed(2)}`, color: metrics.totalPnL >= 0 ? "text-success" : "text-destructive" },
          ].map(stat => (
            <div key={stat.label} className="p-3 rounded-lg bg-card/50 border border-border/20 backdrop-blur-sm">
              <p className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">{stat.label}</p>
              <p className={`text-lg font-bold mt-1 ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Tabbed Sections */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid grid-cols-4 md:grid-cols-8 w-full bg-card/50 border border-border/20">
            <TabsTrigger value="overview" className="gap-1.5 text-xs"><PieChart className="w-3 h-3" />Overview</TabsTrigger>
            <TabsTrigger value="setups" className="gap-1.5 text-xs"><BarChart3 className="w-3 h-3" />Setups</TabsTrigger>
            <TabsTrigger value="confluence" className="gap-1.5 text-xs"><Target className="w-3 h-3" />Confluence</TabsTrigger>
            <TabsTrigger value="livecharts" className="gap-1.5 text-xs"><LineChartIcon className="w-3 h-3" />Live Charts</TabsTrigger>
            <TabsTrigger value="instruments" className="gap-1.5 text-xs"><Target className="w-3 h-3" />Instruments</TabsTrigger>
            <TabsTrigger value="monthly" className="gap-1.5 text-xs"><TrendingUp className="w-3 h-3" />Monthly</TabsTrigger>
            <TabsTrigger value="management" className="gap-1.5 text-xs"><Activity className="w-3 h-3" />Management</TabsTrigger>
            <TabsTrigger value="advanced" className="gap-1.5 text-xs"><Download className="w-3 h-3" />Advanced</TabsTrigger>
          </TabsList>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview" className="space-y-6">
            {/* Radial Gauges Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <InstrumentRadialChart trades={trades} title="Avg Execution Rate" metricType="execution" color="#3b82f6" />
              <InstrumentRadialChart trades={trades} title="Average Win Rate" metricType="win" color="#22c55e" />
              <div className="flex items-center justify-center">
                <RadialGaugeChart value={missRate} label="Miss Rate" color="hsl(0 84% 60%)" size={160} />
              </div>
              <InstrumentRadialChart trades={trades} title="Avg Missing Rate" metricType="miss" color="#a855f7" />
            </div>

            {/* Equity Curve + Total Pips */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <EquityCurveChart data={equityData} />
              </div>
              <TotalPipsGauge totalPips={totalPips} />
            </div>

            {/* Win/Loss Distribution */}
            <WinLossDistribution trades={trades} />
          </TabsContent>

          {/* LIVE CHARTS TAB */}
          <TabsContent value="livecharts" className="space-y-6">
            <LiveChartsPanel />
          </TabsContent>

          {/* SETUPS TAB - Execution/Win/Loss Rate by Setup */}
          <TabsContent value="setups" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <RateBySetup trades={trades} mode="execution" />
              <RateBySetup trades={trades} mode="win" />
              <RateBySetup trades={trades} mode="loss" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <WinRateByStrategy trades={trades} title="Win Rate by Strategy" />
              <WinRateByStrategy trades={trades} title="Loss Rate by Strategy" showLossRate />
            </div>
            <SessionHeatmap trades={trades} />
          </TabsContent>

          {/* CONFLUENCE TAB - Win/Losing Rate by Confluence factors */}
          <TabsContent value="confluence" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <RateByConfluence trades={trades} />
              <RateByConfluence trades={trades} showLossRate />
            </div>
          </TabsContent>

          {/* INSTRUMENTS TAB */}
          <TabsContent value="instruments" className="space-y-6">
            <InstrumentDetailView trades={trades} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <WinRateByInstrument trades={trades} />
              <WinRateByInstrument trades={trades} showLossRate />
            </div>
            <PerformanceBreakdown trades={trades} />
          </TabsContent>

          {/* MONTHLY TAB */}
          <TabsContent value="monthly" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <WinRateByMonth trades={trades} />
              <ExecutionRateByMonth trades={trades} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CumulativeTradesChart trades={trades} />
              <TradesPerMonth trades={trades} />
            </div>
          </TabsContent>

          {/* MANAGEMENT TAB */}
          <TabsContent value="management" className="space-y-6">
            <ExecutedTradesTimeline trades={trades} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <MistakeStats trades={trades} />
              <TradesPerMonth trades={trades} />
            </div>
          </TabsContent>

          {/* ADVANCED TAB */}
          <TabsContent value="advanced" className="space-y-6">
            {/* Detailed metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Largest Win", value: `$${metrics.largestWin.toFixed(2)}`, color: "text-success" },
                { label: "Largest Loss", value: `$${metrics.largestLoss.toFixed(2)}`, color: "text-destructive" },
                { label: "Avg Win", value: `$${metrics.avgWin.toFixed(2)}`, color: "text-success" },
                { label: "Avg Loss", value: `$${metrics.avgLoss.toFixed(2)}`, color: "text-destructive" },
                { label: "Winning Trades", value: metrics.winningTrades.toString(), color: "text-success" },
                { label: "Losing Trades", value: metrics.losingTrades.toString(), color: "text-destructive" },
                { label: "Execution Rate", value: `${executionRate.toFixed(1)}%`, color: "text-primary" },
                { label: "Loss Rate", value: `${lossRate.toFixed(1)}%`, color: "text-destructive" },
              ].map(stat => (
                <div key={stat.label} className="p-4 rounded-lg bg-card/50 border border-border/20 backdrop-blur-sm">
                  <p className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">{stat.label}</p>
                  <p className={`text-xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
                </div>
              ))}
            </div>

            {/* All breakdowns */}
            <PerformanceBreakdown trades={trades} />
            <SessionHeatmap trades={trades} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
