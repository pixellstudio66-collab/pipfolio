import { useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BacktestTrade } from "@/hooks/useBacktestTrades";
import { EquityCurveChart } from "@/components/charts/EquityCurveChart";
import { WinLossDistribution } from "@/components/charts/WinLossDistribution";
import { PerformanceBreakdown } from "@/components/charts/PerformanceBreakdown";
import { PerformanceHeatmap } from "@/components/charts/PerformanceHeatmap";
import { InstrumentsSection } from "@/components/InstrumentsSection";
import { SessionHeatmap } from "@/components/charts/SessionHeatmap";
import { WinRateByMonth } from "@/components/charts/WinRateByMonth";
import { TradesPerMonth } from "@/components/charts/TradesPerMonth";
import { CumulativeTradesChart } from "@/components/charts/CumulativeTradesChart";
import { MistakeStats } from "@/components/charts/MistakeStats";
import { WinRateByStrategy } from "@/components/charts/WinRateByStrategy";
import { WinRateByInstrument } from "@/components/charts/WinRateByInstrument";
import { RadialGaugeChart } from "@/components/charts/RadialGaugeChart";
import { TotalPipsGauge } from "@/components/charts/TotalPipsGauge";
import { BacktestAnalytics } from "@/components/BacktestAnalytics";
import { PieChart, BarChart3, Target, TrendingUp, Activity } from "lucide-react";
import { format } from "date-fns";

interface BacktestAnalyticsTabsProps {
  trades: BacktestTrade[];
}

// Convert backtest trades to the format expected by analytics charts
function toChartTrades(trades: BacktestTrade[]) {
  return trades.map((t) => ({
    ...t,
    id: t.id,
    user_id: t.user_id,
    entry_date: t.trade_date,
    exit_date: t.trade_date,
    exit_time: null,
    entry_time: null,
    instrument: t.symbol,
    position_type: t.direction,
    fees: 0,
    created_at: t.created_at,
    updated_at: t.updated_at,
    strategy_tag: t.setup_type,
    session_tag: null,
    market_condition: null,
    emotion_tag: null,
    trade_grade: null,
    screenshot_before: null,
    screenshot_after: null,
    mistake_tags: [],
    setup_description: null,
    lessons_learned: null,
    notes: t.notes,
    reason: null,
    target: t.take_profit,
    trade_quality_rating: null,
    stop_loss: t.stop_loss,
  }));
}

export const BacktestAnalyticsTabs = ({ trades }: BacktestAnalyticsTabsProps) => {
  const chartTrades = useMemo(() => toChartTrades(trades), [trades]);
  const closedTrades = trades.filter((t) => t.exit_price && t.pnl !== null);

  const equityCurveData = useMemo(() => {
    const sorted = [...closedTrades].sort(
      (a, b) => new Date(a.trade_date).getTime() - new Date(b.trade_date).getTime()
    );
    let balance = 0;
    return sorted.map((t) => {
      balance += t.pnl || 0;
      return { date: format(new Date(t.trade_date), "MMM dd"), balance, pnl: t.pnl || 0 };
    });
  }, [closedTrades]);

  const totalPnl = closedTrades.reduce((s, t) => s + (t.pnl || 0), 0);
  const wins = closedTrades.filter((t) => t.result === "win");
  const losses = closedTrades.filter((t) => t.result === "loss");
  const winRate = closedTrades.length > 0 ? (wins.length / closedTrades.length) * 100 : 0;
  const lossRate = closedTrades.length > 0 ? (losses.length / closedTrades.length) * 100 : 0;
  const avgWin = wins.length > 0 ? wins.reduce((s, t) => s + (t.pnl || 0), 0) / wins.length : 0;
  const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((s, t) => s + (t.pnl || 0), 0) / losses.length) : 0;
  const profitFactor = avgLoss > 0 ? (avgWin * wins.length) / (avgLoss * losses.length) : wins.length > 0 ? Infinity : 0;
  const expectancy = closedTrades.length > 0 ? totalPnl / closedTrades.length : 0;
  const rrValues = closedTrades.map((t) => t.rr_ratio).filter((r): r is number => r !== null);
  const avgRR = rrValues.length > 0 ? rrValues.reduce((s, r) => s + r, 0) / rrValues.length : 0;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          { label: "Total Trades", value: closedTrades.length.toString(), color: "text-foreground" },
          { label: "Win Rate", value: `${winRate.toFixed(1)}%`, color: winRate >= 50 ? "text-success" : "text-destructive" },
          { label: "Profit Factor", value: profitFactor === Infinity ? "∞" : profitFactor.toFixed(2), color: profitFactor >= 1 ? "text-success" : "text-destructive" },
          { label: "Avg R:R", value: avgRR.toFixed(2), color: "text-primary" },
          { label: "Expectancy", value: `$${expectancy.toFixed(2)}`, color: expectancy > 0 ? "text-success" : "text-destructive" },
          { label: "Total P&L", value: `$${totalPnl.toFixed(2)}`, color: totalPnl >= 0 ? "text-success" : "text-destructive" },
        ].map((stat) => (
          <div key={stat.label} className="p-3 rounded-lg bg-card/50 border border-border/20 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">{stat.label}</p>
            <p className={`text-lg font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid grid-cols-3 md:grid-cols-6 w-full bg-card/50 border border-border/20">
          <TabsTrigger value="overview" className="gap-1.5 text-xs"><PieChart className="w-3 h-3" />Overview</TabsTrigger>
          <TabsTrigger value="setups" className="gap-1.5 text-xs"><BarChart3 className="w-3 h-3" />Setups</TabsTrigger>
          <TabsTrigger value="instruments" className="gap-1.5 text-xs"><Target className="w-3 h-3" />Instruments</TabsTrigger>
          <TabsTrigger value="monthly" className="gap-1.5 text-xs"><TrendingUp className="w-3 h-3" />Monthly</TabsTrigger>
          <TabsTrigger value="management" className="gap-1.5 text-xs"><Activity className="w-3 h-3" />Management</TabsTrigger>
          <TabsTrigger value="detailed" className="gap-1.5 text-xs"><BarChart3 className="w-3 h-3" />Detailed</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <RadialGaugeChart value={winRate} label="Win Rate" color="hsl(142 76% 36%)" size={160} />
            <RadialGaugeChart value={lossRate} label="Loss Rate" color="hsl(0 84% 60%)" size={160} />
            <RadialGaugeChart value={100 - winRate - lossRate} label="Breakeven" color="hsl(45 93% 47%)" size={160} />
            <TotalPipsGauge totalPips={totalPnl} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {equityCurveData.length > 0 && <EquityCurveChart data={equityCurveData} />}
            {chartTrades.length > 0 && <WinLossDistribution trades={chartTrades as any} />}
          </div>
        </TabsContent>

        {/* SETUPS */}
        <TabsContent value="setups" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <WinRateByStrategy trades={chartTrades as any} title="Win Rate by Setup" />
            <WinRateByStrategy trades={chartTrades as any} title="Loss Rate by Setup" showLossRate />
          </div>
        </TabsContent>

        {/* INSTRUMENTS */}
        <TabsContent value="instruments" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <WinRateByInstrument trades={chartTrades as any} />
            <WinRateByInstrument trades={chartTrades as any} showLossRate />
          </div>
          <PerformanceBreakdown trades={chartTrades as any} />
          <InstrumentsSection trades={trades} />
        </TabsContent>

        {/* MONTHLY */}
        <TabsContent value="monthly" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <WinRateByMonth trades={chartTrades as any} />
            <TradesPerMonth trades={chartTrades as any} />
          </div>
          <CumulativeTradesChart trades={chartTrades as any} />
          <PerformanceHeatmap trades={trades} />
        </TabsContent>

        {/* MANAGEMENT */}
        <TabsContent value="management" className="space-y-6">
          <BacktestAnalytics trades={trades} />
        </TabsContent>

        {/* DETAILED */}
        <TabsContent value="detailed" className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Avg Win", value: `$${avgWin.toFixed(2)}`, color: "text-success" },
              { label: "Avg Loss", value: `$${avgLoss.toFixed(2)}`, color: "text-destructive" },
              { label: "Winning Trades", value: wins.length.toString(), color: "text-success" },
              { label: "Losing Trades", value: losses.length.toString(), color: "text-destructive" },
              { label: "Largest Win", value: `$${wins.length > 0 ? Math.max(...wins.map((t) => t.pnl || 0)).toFixed(2) : "0.00"}`, color: "text-success" },
              { label: "Largest Loss", value: `$${losses.length > 0 ? Math.abs(Math.min(...losses.map((t) => t.pnl || 0))).toFixed(2) : "0.00"}`, color: "text-destructive" },
              { label: "Avg R:R", value: avgRR.toFixed(2), color: "text-primary" },
              { label: "Profit Factor", value: profitFactor === Infinity ? "∞" : profitFactor.toFixed(2), color: profitFactor >= 1 ? "text-success" : "text-destructive" },
            ].map((stat) => (
              <div key={stat.label} className="p-4 rounded-lg bg-card/50 border border-border/20 backdrop-blur-sm">
                <p className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">{stat.label}</p>
                <p className={`text-xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
              </div>
            ))}
          </div>
          <PerformanceBreakdown trades={chartTrades as any} />
        </TabsContent>
      </Tabs>
    </div>
  );
};
