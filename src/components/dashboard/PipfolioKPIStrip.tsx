import { motion } from "framer-motion";
import { TrendingDown, Target, Percent, AlertTriangle, CalendarX, Award } from "lucide-react";
import type { AdvancedPortfolioMetrics } from "@/utils/advancedMetrics";
import { ReactNode } from "react";

interface Props { metrics: AdvancedPortfolioMetrics }

interface Item {
  label: string;
  value: string;
  sub?: string;
  tone: "profit" | "loss" | "neutral" | "accent" | "warn";
  icon: ReactNode;
}

export const PipfolioKPIStrip = ({ metrics }: Props) => {
  const items: Item[] = [
    { label: "Max Drawdown", value: `${metrics.maxDrawdownPercent.toFixed(1)}%`, sub: `-$${metrics.maxDrawdown.toFixed(0)}`, tone: "loss", icon: <TrendingDown className="w-3.5 h-3.5" /> },
    { label: "Win Rate", value: `${metrics.winRate.toFixed(1)}%`, sub: `${metrics.winningTrades}W / ${metrics.losingTrades}L`, tone: metrics.winRate >= 50 ? "profit" : "neutral", icon: <Target className="w-3.5 h-3.5" /> },
    { label: "Avg RR", value: metrics.avgRR.toFixed(2), sub: "Risk / Reward", tone: "accent", icon: <Percent className="w-3.5 h-3.5" /> },
    { label: "Largest Loss", value: `-$${Math.abs(metrics.largestLoss).toFixed(0)}`, sub: "Worst single trade", tone: "loss", icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    { label: "Sharpe", value: metrics.sharpeRatio.toFixed(2), sub: "Risk-adjusted", tone: "accent", icon: <Award className="w-3.5 h-3.5" /> },
    { label: "Longest Loss Streak", value: `${metrics.maxConsecutiveLosses}`, sub: "consecutive", tone: "warn", icon: <CalendarX className="w-3.5 h-3.5" /> },
  ];

  const toneColor = (t: Item["tone"]) =>
    t === "profit" ? "#10B981" : t === "loss" ? "#EF4444" : t === "accent" ? "#A78BFA" : t === "warn" ? "#F59E0B" : "#E5E7EB";

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {items.map((k, i) => (
        <motion.div
          key={k.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03, duration: 0.3 }}
          whileHover={{ y: -2, transition: { duration: 0.15 } }}
          className="pf-glass-card p-3.5 relative overflow-hidden group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[9px] uppercase tracking-widest text-white/45 font-semibold">{k.label}</span>
            <span style={{ color: toneColor(k.tone) }}>{k.icon}</span>
          </div>
          <div className="kpi-num text-lg sm:text-xl font-bold" style={{ color: toneColor(k.tone) }}>{k.value}</div>
          {k.sub && <div className="text-[10px] text-white/45 mt-0.5">{k.sub}</div>}
        </motion.div>
      ))}
    </div>
  );
};
