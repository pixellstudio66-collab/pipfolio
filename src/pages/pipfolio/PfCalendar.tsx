import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp, Activity } from "lucide-react";
import { PfLayout } from "@/components/pipfolio/PfLayout";
import { PF_COLORS, PfCard } from "@/components/pipfolio/PfKit";
import { compact, money } from "@/data/pipfolioMock";
import { usePfAnalytics } from "@/hooks/usePfAnalytics";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function PfCalendar() {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const { buildCalendar } = usePfAnalytics();
  const days = useMemo(() => buildCalendar(cursor.getFullYear(), cursor.getMonth()), [cursor, buildCalendar]);
  const byDay = useMemo(() => new Map(days.map((d) => [d.date.getDate(), d])), [days]);

  const total = days.reduce((s, d) => s + d.pnl, 0);
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const firstDow = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();

  const weeks = useMemo(() => {
    const out: { label: string; pnl: number; days: number }[] = [];
    for (let w = 0; w < 6; w++) {
      const start = w * 7 - firstDow + 1;
      const ds = days.filter((d) => d.date.getDate() >= start && d.date.getDate() < start + 7);
      out.push({ label: `Week ${w + 1}`, pnl: ds.reduce((s, d) => s + d.pnl, 0), days: ds.length });
    }
    return out;
  }, [days, firstDow]);

  const shift = (n: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));

  return (
    <PfLayout>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Trading Calendar</h1>
          <p className="text-sm text-[#9CA3AF]">Monthly P&L overview</p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">Monthly P&L</p>
            <p className="text-xl font-bold tabular-nums" style={{ color: total >= 0 ? PF_COLORS.green : PF_COLORS.red }}>
              {total >= 0 ? "+" : ""}{money(total)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">Days</p>
            <p className="text-xl font-bold tabular-nums">{days.length}</p>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => shift(-1)} className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.06] text-[#9CA3AF] hover:text-[#F5F5F5]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
              className="rounded-xl border border-white/[0.06] px-3 py-2 text-xs font-medium hover:bg-white/[0.05]"
            >
              Today
            </button>
            <button onClick={() => shift(1)} className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.06] text-[#9CA3AF] hover:text-[#F5F5F5]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
        <PfCard>
          <h2 className="mb-4 text-lg font-semibold">
            {cursor.toLocaleString("en-US", { month: "long", year: "numeric" })}
          </h2>
          <div className="mb-2 grid grid-cols-7 gap-2">
            {DOW.map((d) => (
              <p key={d} className="text-center text-[11px] text-[#6B7280]">{d}</p>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: firstDow }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const n = i + 1;
              const d = byDay.get(n);
              const isToday =
                today.getDate() === n && today.getMonth() === cursor.getMonth() && today.getFullYear() === cursor.getFullYear();
              if (!d)
                return (
                  <div
                    key={n}
                    className={`grid aspect-square place-items-center rounded-xl text-sm text-[#6B7280] ${isToday ? "border border-[#8B5CF6]" : ""}`}
                  >
                    {n}
                  </div>
                );
              const win = d.pnl >= 0;
              return (
                <div
                  key={n}
                  className="flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border p-1 text-center"
                  style={{
                    background: win ? PF_COLORS.greenSoft : PF_COLORS.redSoft,
                    borderColor: win ? "rgba(0,217,100,0.25)" : "rgba(240,66,77,0.25)",
                  }}
                >
                  <span className="text-xs font-medium">{n}</span>
                  <span className="text-[11px] font-bold tabular-nums" style={{ color: win ? PF_COLORS.green : PF_COLORS.red }}>
                    {compact(d.pnl)}
                  </span>
                  <span className="text-[9px] text-[#9CA3AF]">{d.trades} trades</span>
                  <span className="text-[9px] text-[#6B7280]">{d.winPct}%</span>
                </div>
              );
            })}
          </div>
        </PfCard>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-[#9CA3AF]">Weekly Summary</h2>
          <div className="space-y-3">
            {weeks.map((w) => (
              <PfCard key={w.label} className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{w.label}</p>
                  {w.days === 0 ? (
                    <Activity className="h-4 w-4 text-[#6B7280]" />
                  ) : w.pnl >= 0 ? (
                    <TrendingUp className="h-4 w-4" style={{ color: PF_COLORS.green }} />
                  ) : (
                    <TrendingDown className="h-4 w-4" style={{ color: PF_COLORS.red }} />
                  )}
                </div>
                {w.days === 0 ? (
                  <p className="mt-2 text-sm text-[#6B7280]">No trades</p>
                ) : (
                  <>
                    <p className="mt-1.5 text-xl font-bold tabular-nums" style={{ color: w.pnl >= 0 ? PF_COLORS.green : PF_COLORS.red }}>
                      {w.pnl >= 0 ? "+" : ""}{money(w.pnl)}
                    </p>
                    <p className="text-xs text-[#6B7280]">{w.days} days</p>
                  </>
                )}
              </PfCard>
            ))}
          </div>
        </div>
      </div>
    </PfLayout>
  );
}
