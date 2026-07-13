import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { DayTradesDialog } from "./DayTradesDialog";

interface Props { trades: Trade[] }

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const TradingActivityHeatmap = ({ trades }: Props) => {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const { grid, totalPnL, tradingDays, longestStreak, currentStreak, year, monthOffsets } = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const start = new Date(year, 0, 1);
    // Align to Sunday start
    const startDay = start.getDay();
    const gridStart = new Date(start);
    gridStart.setDate(gridStart.getDate() - startDay);

    // Build day map
    const dayMap: Record<string, number> = {};
    let totalPnL = 0;
    for (const t of trades) {
      if (t.exit_price === null) continue;
      const d = new Date(t.entry_date);
      if (d.getFullYear() !== year) continue;
      const key = t.entry_date;
      const p = calculateTradeMetrics(t).pnlNet;
      dayMap[key] = (dayMap[key] || 0) + p;
      totalPnL += p;
    }

    // 53 weeks x 7 days
    const grid: { date: Date; pnl: number | null }[][] = [];
    for (let w = 0; w < 53; w++) {
      const week: { date: Date; pnl: number | null }[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(gridStart);
        date.setDate(gridStart.getDate() + w * 7 + d);
        const key = date.toISOString().slice(0, 10);
        const pnl = date.getFullYear() === year ? (dayMap[key] ?? null) : null;
        week.push({ date, pnl });
      }
      grid.push(week);
    }

    // Compute month label offsets (which week each month starts)
    const monthOffsets: { label: string; weekIdx: number }[] = [];
    let lastMonth = -1;
    for (let w = 0; w < grid.length; w++) {
      const firstOfWeek = grid[w][0].date;
      if (firstOfWeek.getFullYear() === year && firstOfWeek.getMonth() !== lastMonth) {
        monthOffsets.push({ label: MONTH_LABELS[firstOfWeek.getMonth()], weekIdx: w });
        lastMonth = firstOfWeek.getMonth();
      }
    }

    // Trading days + streaks
    const sortedDays = Object.keys(dayMap).sort();
    const tradingDays = sortedDays.length;

    let longestStreak = 0;
    let cur = 0;
    let prevDate: Date | null = null;
    for (const key of sortedDays) {
      const d = new Date(key);
      if (prevDate) {
        const diff = (d.getTime() - prevDate.getTime()) / 86400000;
        if (diff === 1) cur++;
        else cur = 1;
      } else cur = 1;
      if (cur > longestStreak) longestStreak = cur;
      prevDate = d;
    }

    // Current streak = consecutive days ending on the most recent trading day
    let currentStreak = 0;
    if (sortedDays.length > 0) {
      currentStreak = 1;
      for (let i = sortedDays.length - 1; i > 0; i--) {
        const a = new Date(sortedDays[i]);
        const b = new Date(sortedDays[i - 1]);
        if ((a.getTime() - b.getTime()) / 86400000 === 1) currentStreak++;
        else break;
      }
    }

    return { grid, totalPnL, tradingDays, longestStreak, currentStreak, year, monthOffsets };
  }, [trades]);

  const cellColor = (pnl: number | null) => {
    if (pnl === null) return "rgba(255,255,255,0.03)";
    if (pnl === 0) return "rgba(255,255,255,0.06)";
    const mag = Math.min(1, Math.abs(pnl) / 500);
    if (pnl > 0) return `rgba(16,185,129,${0.25 + mag * 0.65})`;
    return `rgba(239,68,68,${0.25 + mag * 0.65})`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="pf-glass-card p-5 sm:p-6 h-full flex flex-col"
    >
      <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-bold text-white/95">Trading Activity</h3>
          <p className="text-xs text-white/50 mt-0.5">{tradingDays} trading days in {year}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-white/50">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: "rgba(239,68,68,0.75)" }} /> Loss</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: "rgba(16,185,129,0.75)" }} /> Profit</span>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto obsidian-scroll pb-2">
        <div className="min-w-[720px]">
          {/* Month labels */}
          <div className="relative h-4 mb-1.5 text-[10px] text-white/40 font-medium">
            {monthOffsets.map((m) => (
              <span key={m.label} className="absolute" style={{ left: `${(m.weekIdx / grid.length) * 100}%` }}>
                {m.label}
              </span>
            ))}
          </div>
          {/* Grid */}
          <div className="flex gap-[3px]">
            {grid.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((day, di) => {
                  const clickable = day.pnl !== null;
                  return (
                    <button
                      key={di}
                      type="button"
                      disabled={!clickable}
                      onClick={() => clickable && setSelectedDate(day.date)}
                      title={day.pnl !== null ? `${day.date.toISOString().slice(0, 10)}: ${day.pnl >= 0 ? "+" : ""}$${day.pnl.toFixed(2)}` : ""}
                      className={`w-[11px] h-[11px] rounded-[2px] transition-transform ${clickable ? "cursor-pointer hover:scale-[1.6] hover:ring-1 hover:ring-white/40" : "cursor-default"}`}
                      style={{ background: cellColor(day.pnl) }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 mt-5 pt-5 border-t border-white/5">
        <div>
          <div className="kpi-num text-lg font-bold text-white/95">{tradingDays}</div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Trading Days</div>
        </div>
        <div>
          <div className="kpi-num text-lg font-bold text-white/95">{currentStreak}</div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Current Streak</div>
        </div>
        <div>
          <div className="kpi-num text-lg font-bold text-white/95">{longestStreak}</div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Longest Streak</div>
        </div>
        <div>
          <div className="kpi-num text-lg font-bold" style={{ color: totalPnL >= 0 ? "#10B981" : "#EF4444" }}>
            {totalPnL >= 0 ? "+" : "-"}${Math.abs(totalPnL).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Total P&L</div>
        </div>
      </div>

      <DayTradesDialog
        open={!!selectedDate}
        onOpenChange={(v) => !v && setSelectedDate(null)}
        date={selectedDate}
        trades={trades}
      />
    </motion.div>
  );
};

      <div className="grid grid-cols-4 gap-3 mt-5 pt-5 border-t border-white/5">
        <div>
          <div className="kpi-num text-lg font-bold text-white/95">{tradingDays}</div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Trading Days</div>
        </div>
        <div>
          <div className="kpi-num text-lg font-bold text-white/95">{currentStreak}</div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Current Streak</div>
        </div>
        <div>
          <div className="kpi-num text-lg font-bold text-white/95">{longestStreak}</div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Longest Streak</div>
        </div>
        <div>
          <div className="kpi-num text-lg font-bold" style={{ color: totalPnL >= 0 ? "#10B981" : "#EF4444" }}>
            {totalPnL >= 0 ? "+" : "-"}${Math.abs(totalPnL).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">Total P&L</div>
        </div>
      </div>
    </motion.div>
  );
};
