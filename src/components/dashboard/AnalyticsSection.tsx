import { motion } from "framer-motion";
import { BarChart3, Lightbulb, TrendingUp, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useTrades } from "@/hooks/useTrades";
import { calculatePortfolioMetrics, calculateTradeMetrics } from "@/utils/tradeCalculations";
import { EquityCurveChart } from "@/components/charts/EquityCurveChart";

export const AnalyticsSection = () => {
  const { trades } = useTrades();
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

  // Generate insights based on data
  const insights: { text: string; type: "success" | "warning" | "info" }[] = [];
  
  // Session insights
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
      text: `You perform best during ${bestSession.session.toUpperCase()} session (${bestSession.winRate.toFixed(0)}% win rate)`,
      type: "success",
    });
  }

  // Emotion insights
  const emotionalTrades = trades.filter(t => 
    (t.emotion_tag === "fear" || t.emotion_tag === "greed" || t.emotion_tag === "fomo" || t.emotion_tag === "revenge") &&
    t.exit_price
  );
  if (emotionalTrades.length > 0) {
    const emotionalLosses = emotionalTrades.filter(t => {
      const m = calculateTradeMetrics(t);
      return m.pnlNet < 0;
    }).length;
    const lossRate = (emotionalLosses / emotionalTrades.length) * 100;
    if (lossRate > 50) {
      insights.push({
        text: `Emotional trades have a ${lossRate.toFixed(0)}% loss rate. Consider waiting before entering.`,
        type: "warning",
      });
    }
  }

  // Win rate insight
  if (metrics.winRate < 50 && metrics.totalTrades > 5) {
    insights.push({
      text: `Win rate is below 50%. Focus on quality setups over quantity.`,
      type: "warning",
    });
  } else if (metrics.winRate >= 60) {
    insights.push({
      text: `Great win rate of ${metrics.winRate.toFixed(0)}%! Keep following your system.`,
      type: "success",
    });
  }

  const getInsightStyles = (type: "success" | "warning" | "info") => {
    switch (type) {
      case "success":
        return "bg-success/8 border-success/20 text-success";
      case "warning":
        return "bg-orange-500/8 border-orange-500/20 text-orange-500";
      default:
        return "bg-primary/8 border-primary/20 text-primary";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7 }}
      className="notion-card-elevated p-6"
    >
      {/* Section Header */}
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

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label: "Total Trades", value: metrics.totalTrades, color: "text-foreground" },
          { label: "Win Rate", value: `${metrics.winRate.toFixed(1)}%`, color: metrics.winRate >= 50 ? "text-success" : "text-destructive" },
          { label: "Profit Factor", value: metrics.profitFactor.toFixed(2), color: metrics.profitFactor >= 1 ? "text-success" : "text-destructive" },
          { label: "Avg R:R", value: metrics.avgRR.toFixed(2), color: "text-primary" },
        ].map((stat, i) => (
          <div key={stat.label} className="p-3 rounded-lg bg-muted/20 border border-border/20">
            <p className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">{stat.label}</p>
            <p className={`text-lg font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Equity Curve */}
      <div className="mb-5 p-4 rounded-xl bg-muted/10 border border-border/20">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-muted-foreground/60" />
          <span className="text-xs font-medium text-muted-foreground">Equity Curve</span>
        </div>
        <EquityCurveChart data={equityData} />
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

      <Link to="/ai-insights" className="block mt-5">
        <Button variant="ghost" size="sm" className="w-full text-xs h-9 border border-border/30 hover:bg-muted/30">
          View Full Analytics
        </Button>
      </Link>
    </motion.div>
  );
};
