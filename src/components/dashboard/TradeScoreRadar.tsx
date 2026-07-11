import { motion } from "framer-motion";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from "recharts";
import type { AdvancedPortfolioMetrics } from "@/utils/advancedMetrics";
import { useMemo } from "react";

interface Props { metrics: AdvancedPortfolioMetrics }

export const TradeScoreRadar = ({ metrics }: Props) => {
  const { data, score, label } = useMemo(() => {
    const winRate = Math.min(100, metrics.winRate);
    const rr = Math.min(100, metrics.avgRR * 33); // 3+ RR = 100
    const consistency = Math.max(0, 100 - metrics.maxDrawdownPercent * 3);
    const recovery = Math.min(100, Math.max(0, metrics.recoveryFactor * 20));
    const discipline = Math.max(0, 100 - metrics.maxConsecutiveLosses * 8);
    const profitability = Math.min(100, metrics.profitFactor * 40);

    const data = [
      { axis: "Win Rate", value: winRate },
      { axis: "Risk/Reward", value: rr },
      { axis: "Consistency", value: consistency },
      { axis: "Discipline", value: discipline },
      { axis: "Profitability", value: profitability },
      { axis: "Recovery", value: recovery },
    ];

    const score = Math.round((winRate + rr + consistency + discipline + profitability + recovery) / 6);
    const label = score >= 80 ? "Elite" : score >= 65 ? "Improving" : score >= 50 ? "Developing" : score >= 30 ? "Learning" : "Early Stage";
    return { data, score, label };
  }, [metrics]);

  const scoreColor = score >= 65 ? "#F59E0B" : score >= 40 ? "#A78BFA" : "#94A3B8";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="pf-glass-card p-5 sm:p-6 h-full"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-white/95">Trade Score</h3>
          <p className="text-xs text-white/50 mt-0.5">Your overall trading performance</p>
        </div>
        <div className="text-right">
          <div className="kpi-num text-4xl font-bold" style={{ color: scoreColor }}>{score}</div>
          <div className="text-xs font-medium mt-0.5" style={{ color: scoreColor }}>{label}</div>
        </div>
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data}>
            <PolarGrid stroke="rgba(255,255,255,0.08)" />
            <PolarAngleAxis
              dataKey="axis"
              tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11, fontWeight: 500 }}
            />
            <Radar
              name="score"
              dataKey="value"
              stroke="#8B5CF6"
              strokeWidth={2}
              fill="url(#pfRadarFill)"
              fillOpacity={0.5}
            />
            <defs>
              <radialGradient id="pfRadarFill">
                <stop offset="0%" stopColor="#A855F7" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#6D28FF" stopOpacity={0.15} />
              </radialGradient>
            </defs>
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};
