import { motion } from "framer-motion";
import { BarChart3, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  const insights = [];
  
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
      type: "success" as const,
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
        type: "warning" as const,
      });
    }
  }

  // Win rate insight
  if (metrics.winRate < 50 && metrics.totalTrades > 5) {
    insights.push({
      text: `Win rate is below 50%. Focus on quality setups over quantity.`,
      type: "warning" as const,
    });
  } else if (metrics.winRate >= 60) {
    insights.push({
      text: `Great win rate of ${metrics.winRate.toFixed(0)}%! Keep following your system.`,
      type: "success" as const,
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7 }}
      className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-accent rounded-full" />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Analytics
          </h3>
        </div>
        <Link to="/ai-insights">
          <Button variant="ghost" size="sm" className="gap-1 text-xs">
            <Lightbulb className="w-3 h-3" />
            AI Insights
          </Button>
        </Link>
      </div>

      {/* Equity Curve */}
      <div className="mb-6">
        <EquityCurveChart data={equityData} />
      </div>

      {/* Auto Insights */}
      {insights.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
            <Lightbulb className="w-3 h-3" />
            Insights
          </h4>
          {insights.map((insight, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 + index * 0.1 }}
              className={`p-3 rounded-lg text-sm ${
                insight.type === "success"
                  ? "bg-success/10 text-success border border-success/20"
                  : "bg-orange-500/10 text-orange-500 border border-orange-500/20"
              }`}
            >
              {insight.text}
            </motion.div>
          ))}
        </div>
      )}

      <Link to="/ai-insights" className="block mt-4">
        <Button variant="outline" size="sm" className="w-full text-xs">
          View Full Analytics
        </Button>
      </Link>
    </motion.div>
  );
};
