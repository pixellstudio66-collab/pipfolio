import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Activity, Target, Award, AlertTriangle, Percent, DollarSign } from "lucide-react";
import type { AdvancedPortfolioMetrics } from "@/utils/advancedMetrics";
import { ReactNode } from "react";

interface KPI {
  label: string;
  value: string;
  sub?: string;
  icon: ReactNode;
  tone: "profit" | "loss" | "neutral" | "accent";
}

const fmtMoney = (n: number) => (isFinite(n) ? `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}` : "—");
const fmtNum = (n: number, d = 2) => (isFinite(n) ? n.toFixed(d) : "—");
const fmtPct = (n: number) => (isFinite(n) ? `${n.toFixed(1)}%` : "—");

interface Props { metrics: AdvancedPortfolioMetrics }

export const CommandKPIGrid = ({ metrics }: Props) => {
  const kpis: KPI[] = [
    { label: "Net Profit", value: fmtMoney(metrics.netProfit), sub: `${metrics.totalTrades} trades`, icon: <DollarSign className="w-4 h-4" />, tone: metrics.netProfit >= 0 ? "profit" : "loss" },
    { label: "Win Rate", value: fmtPct(metrics.winRate), sub: `${metrics.winningTrades}W / ${metrics.losingTrades}L`, icon: <Target className="w-4 h-4" />, tone: metrics.winRate >= 50 ? "profit" : "neutral" },
    { label: "Max Drawdown", value: fmtPct(metrics.maxDrawdownPercent), sub: fmtMoney(-metrics.maxDrawdown), icon: <AlertTriangle className="w-4 h-4" />, tone: "loss" },
    { label: "Profit Factor", value: metrics.profitFactor === Infinity ? "∞" : fmtNum(metrics.profitFactor), sub: "Gross W/L", icon: <Activity className="w-4 h-4" />, tone: metrics.profitFactor >= 1.5 ? "profit" : "neutral" },
    { label: "Sharpe", value: fmtNum(metrics.sharpeRatio), sub: "Risk-adjusted", icon: <TrendingUp className="w-4 h-4" />, tone: "accent" },
    { label: "Sortino", value: fmtNum(metrics.sortinoRatio), sub: "Downside-adj", icon: <TrendingUp className="w-4 h-4" />, tone: "accent" },
    { label: "Calmar", value: fmtNum(metrics.calmarRatio), sub: "vs Max DD", icon: <Award className="w-4 h-4" />, tone: "accent" },
    { label: "Expectancy", value: fmtMoney(metrics.expectancy), sub: `Avg RR ${fmtNum(metrics.avgRR)}`, icon: <Percent className="w-4 h-4" />, tone: metrics.expectancy >= 0 ? "profit" : "loss" },
  ];

  const toneColor = (t: KPI["tone"]) => {
    if (t === "profit") return "#00FF99";
    if (t === "loss") return "#FF4D6D";
    if (t === "accent") return "#C4B5FD";
    return "#94a3b8";
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {kpis.map((k, i) => (
        <motion.div
          key={k.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
        >
          <Card
            className="relative overflow-hidden p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.75),rgba(10,10,18,0.85))] backdrop-blur-sm group cursor-default"
            style={{
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04), 0 8px 24px rgba(0,0,0,0.35)",
            }}
          >
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
              style={{
                background: `radial-gradient(400px circle at 50% 0%, ${toneColor(k.tone)}18, transparent 60%)`,
              }}
            />
            <div className="relative flex items-start justify-between mb-2">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{k.label}</span>
              <span style={{ color: toneColor(k.tone) }}>{k.icon}</span>
            </div>
            <div className="relative">
              <div className="kpi-num text-2xl font-bold" style={{ color: toneColor(k.tone) }}>
                {k.value}
              </div>
              {k.sub && <div className="text-[11px] text-muted-foreground mt-1">{k.sub}</div>}
            </div>
            <div
              className="absolute bottom-0 left-0 right-0 h-[2px] opacity-60"
              style={{ background: `linear-gradient(90deg, transparent, ${toneColor(k.tone)}, transparent)` }}
            />
          </Card>
        </motion.div>
      ))}
    </div>
  );
};
