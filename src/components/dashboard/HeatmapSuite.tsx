import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface Props { trades: Trade[] }

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const cellColor = (v: number, max: number) => {
  if (v === 0) return "rgba(255,255,255,0.03)";
  const ratio = Math.min(Math.abs(v) / (max || 1), 1);
  if (v > 0) return `rgba(0,255,153,${0.15 + ratio * 0.75})`;
  return `rgba(255,77,109,${0.15 + ratio * 0.75})`;
};

export const HeatmapSuite = ({ trades }: Props) => {
  const { byDay, byMonth, bySession } = useMemo(() => {
    const byDay: Record<number, number> = {};
    const byMonth: Record<number, number> = {};
    const bySession: Record<string, number> = { asia: 0, london: 0, ny: 0, other: 0 };
    for (const t of trades.filter(x => x.exit_price !== null)) {
      const d = new Date(t.entry_date);
      const pnl = calculateTradeMetrics(t).pnlNet;
      byDay[d.getDay()] = (byDay[d.getDay()] || 0) + pnl;
      byMonth[d.getMonth()] = (byMonth[d.getMonth()] || 0) + pnl;
      const s = t.session_tag || "other";
      bySession[s] = (bySession[s] || 0) + pnl;
    }
    return { byDay, byMonth, bySession };
  }, [trades]);

  const maxDay = Math.max(...Object.values(byDay).map(Math.abs), 1);
  const maxMonth = Math.max(...Object.values(byMonth).map(Math.abs), 1);
  const maxSession = Math.max(...Object.values(bySession).map(Math.abs), 1);

  const Cell = ({ label, value, max, i }: { label: string; value: number; max: number; i: number }) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: i * 0.03, duration: 0.3 }}
      className="rounded-lg p-2.5 border border-white/5 flex flex-col items-center justify-center min-h-[60px]"
      style={{ background: cellColor(value, max) }}
    >
      <div className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">{label}</div>
      <div className="text-xs font-bold mt-1 kpi-num text-white">
        {value === 0 ? "—" : `${value >= 0 ? "+" : "-"}$${Math.abs(value).toFixed(0)}`}
      </div>
    </motion.div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
        <h4 className="text-sm font-bold mb-3 obsidian-gradient-text">Day of Week</h4>
        <div className="grid grid-cols-7 gap-1.5">
          {DAYS.map((d, i) => <Cell key={d} label={d} value={byDay[i] || 0} max={maxDay} i={i} />)}
        </div>
      </Card>

      <Card className="p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
        <h4 className="text-sm font-bold mb-3 obsidian-gradient-text">Month of Year</h4>
        <div className="grid grid-cols-6 gap-1.5">
          {MONTHS.map((m, i) => <Cell key={m} label={m} value={byMonth[i] || 0} max={maxMonth} i={i} />)}
        </div>
      </Card>

      <Card className="p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
        <h4 className="text-sm font-bold mb-3 obsidian-gradient-text">Session</h4>
        <div className="grid grid-cols-2 gap-1.5">
          {(["asia","london","ny","other"] as const).map((s, i) => (
            <Cell key={s} label={s.toUpperCase()} value={bySession[s] || 0} max={maxSession} i={i} />
          ))}
        </div>
      </Card>
    </div>
  );
};
