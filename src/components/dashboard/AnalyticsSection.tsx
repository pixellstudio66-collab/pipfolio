import { motion } from "framer-motion";
import { BarChart3, Lightbulb, TrendingUp, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useTrades } from "@/hooks/useTrades";
import { calculatePortfolioMetrics, calculateTradeMetrics } from "@/utils/tradeCalculations";
import { EquityCurveChart } from "@/components/charts/EquityCurveChart";
import { RadialGaugeChart } from "@/components/charts/RadialGaugeChart";
import { WinRateByMonth } from "@/components/charts/WinRateByMonth";
import { TradesPerMonth } from "@/components/charts/TradesPerMonth";
import { MistakeStats } from "@/components/charts/MistakeStats";
import { ExecutedTradesTimeline } from "@/components/charts/ExecutedTradesTimeline";
import { WinRateByStrategy } from "@/components/charts/WinRateByStrategy";
import { WinLossDistribution } from "@/components/charts/WinLossDistribution";
import { PerformanceBreakdown } from "@/components/charts/PerformanceBreakdown";

export const AnalyticsSection = () => {
  const { trades } = useTrades();
  const metrics = calculatePortfolioMetrics(trades);
  const closedTrades = trades.filter(t => t.exit_price !== null);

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

  // Calculate execution rate (trades with a grade)
  const gradedTrades = closedTrades.filter(t => t.trade_grade);
  const executionRate = closedTrades.length > 0 ? (gradedTrades.length / closedTrades.length) * 100 : 0;

  // Calculate loss rate
  const lossRate = closedTrades.length > 0 ? (metrics.losingTrades / closedTrades.length) * 100 : 0;

  // Generate insights
  const insights: { text: string; type: "success" | "warning" | "info" }[] = [];
  
  const sessionStats = trades.reduce((acc, t) => {
    if (t.session_tag && t.exit_price) {
      const m = calculateTradeMetrics(t);
      if (!acc[t.session_tag]) acc[t.session_tag] = { wins: 0, total: 0 };
      acc[t.session_tag].total++;
      if (m.pnlNet > 0) acc[t.session_tag].wins++;
    }
    return acc;
  }, {} as Record<string, { wins: number; total: number }>);

  const bestSession = Object.entries(sessionStats).reduce((best, [session, stats]) => {
    const winRate = stats.total > 0 ? (stats.wins / stats.total) * 100 : 0;
    if (winRate > best.winRate) return { session, winRate };
    return best;
  }, { session: "", winRate: 0 });

  if (bestSession.session) {
    insights.push({
      text: `Best session: ${bestSession.session.toUpperCase()} (${bestSession.winRate.toFixed(0)}% win rate)`,
      type: "success",
    });
  }

  const emotionalTrades = trades.filter(t => 
    (t.emotion_tag === "fear" || t.emotion_tag === "greed" || t.emotion_tag === "fomo" || t.emotion_tag === "revenge") && t.exit_price
  );
  if (emotionalTrades.length > 0) {
    const emotionalLosses = emotionalTrades.filter(t => calculateTradeMetrics(t).pnlNet < 0).length;
    const emotionalLossRate = (emotionalLosses / emotionalTrades.length) * 100;
    if (emotionalLossRate > 50) {
      insights.push({ text: `Emotional trades: ${emotionalLossRate.toFixed(0)}% loss rate`, type: "warning" });
    }
  }

  if (metrics.winRate >= 60) {
    insights.push({ text: `Strong ${metrics.winRate.toFixed(0)}% win rate — keep it up!`, type: "success" });
  } else if (metrics.winRate < 50 && metrics.totalTrades > 5) {
    insights.push({ text: `Win rate below 50%. Focus on quality setups.`, type: "warning" });
  }

  const getInsightStyles = (type: "success" | "warning" | "info") => {
    switch (type) {
      case "success": return "bg-success/8 border-success/20 text-success";
      case "warning": return "bg-orange-500/8 border-orange-500/20 text-orange-500";
      default: return "bg-primary/8 border-primary/20 text-primary";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7 }}
      className="space-y-6"
    >
      {/* Section Header */}
      <div className="notion-card-elevated p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="notion-section-header mb-0">
            <div className="notion-section-indicator bg-accent" />
            <BarChart3 className="w-4 h-4 text-muted-foreground/70" />
            <h3 className="notion-section-title">Analytics & Insights</h3>
          </div>
          <Link to="/ai-insights">
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs h-8 px-2.5 hover:bg-muted/50">
              <Lightbulb className="w-3 h-3" />
              AI Insights
              <ArrowUpRight className="w-3 h-3" />
            </Button>
          </Link>
        </div>

        {/* Radial Gauges Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 rounded-xl bg-muted/10 border border-border/20">
          <RadialGaugeChart value={metrics.winRate} label="Win Rate" color="hsl(142 71% 45%)" />
          <RadialGaugeChart value={executionRate} label="Execution Rate" color="hsl(210 100% 60%)" />
          <RadialGaugeChart value={lossRate} label="Loss Rate" color="hsl(0 84% 60%)" />
          <RadialGaugeChart value={metrics.profitFactor > 0 ? Math.min(metrics.profitFactor * 25, 100) : 0} label="Profit Factor" color="hsl(280 80% 60%)" />
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {[
            { label: "Total Trades", value: metrics.totalTrades, color: "text-foreground" },
            { label: "Win Rate", value: `${metrics.winRate.toFixed(1)}%`, color: metrics.winRate >= 50 ? "text-success" : "text-destructive" },
            { label: "Profit Factor", value: metrics.profitFactor.toFixed(2), color: metrics.profitFactor >= 1 ? "text-success" : "text-destructive" },
            { label: "Avg R:R", value: metrics.avgRR.toFixed(2), color: "text-primary" },
          ].map((stat) => (
            <div key={stat.label} className="p-3 rounded-lg bg-muted/20 border border-border/20">
              <p className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">{stat.label}</p>
              <p className={`text-lg font-bold mt-1 ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Auto Insights */}
        {insights.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="w-3.5 h-3.5 text-muted-foreground/60" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Auto Insights</span>
            </div>
            {insights.map((insight, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + index * 0.1 }}
                className={`p-3 rounded-lg text-sm border ${getInsightStyles(insight.type)}`}
              >
                {insight.text}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Equity Curve */}
      <div className="p-4 rounded-xl bg-muted/10 border border-border/20">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-muted-foreground/60" />
          <span className="text-xs font-medium text-muted-foreground">Equity Curve</span>
        </div>
        <EquityCurveChart data={equityData} />
      </div>

      {/* Win Rate & Strategy Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WinRateByStrategy trades={trades} title="Win Rate by Strategy" />
        <WinRateByStrategy trades={trades} title="Loss Rate by Strategy" showLossRate />
      </div>

      {/* Monthly Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WinRateByMonth trades={trades} />
        <TradesPerMonth trades={trades} />
      </div>

      {/* Executed Trades Timeline */}
      <ExecutedTradesTimeline trades={trades} />

      {/* Management Stats & Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MistakeStats trades={trades} />
        <WinLossDistribution trades={trades} />
      </div>

      {/* Performance Breakdown */}
      <PerformanceBreakdown trades={trades} />

      <Link to="/ai-insights" className="block">
        <Button variant="ghost" size="sm" className="w-full text-xs h-9 border border-border/30 hover:bg-muted/30">
          View Full Analytics
        </Button>
      </Link>
    </motion.div>
  );
};
