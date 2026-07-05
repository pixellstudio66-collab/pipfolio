import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Brush, ReferenceArea } from "recharts";
import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { motion } from "framer-motion";

interface Props { trades: Trade[]; startingBalance?: number }

export const InteractiveEquityCurve = ({ trades, startingBalance = 0 }: Props) => {
  const [showDD, setShowDD] = useState(true);
  const [showBenchmark, setShowBenchmark] = useState(false);

  const data = useMemo(() => {
    const closed = trades
      .filter(t => t.exit_price !== null)
      .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime());
    let equity = startingBalance;
    let peak = startingBalance;
    let bench = startingBalance;
    return closed.map((t, i) => {
      const m = calculateTradeMetrics(t);
      equity += m.pnlNet;
      if (equity > peak) peak = equity;
      bench = startingBalance * (1 + 0.0003 * (i + 1)); // ~7% annualized ref line
      const dd = peak - equity;
      return {
        idx: i + 1,
        date: t.entry_date,
        equity: Number(equity.toFixed(2)),
        peak: Number(peak.toFixed(2)),
        drawdown: Number((-dd).toFixed(2)),
        benchmark: Number(bench.toFixed(2)),
      };
    });
  }, [trades, startingBalance]);

  // Find drawdown regions
  const ddRegions = useMemo(() => {
    const regions: { x1: number; x2: number }[] = [];
    let inDD = false, start = 0;
    for (let i = 0; i < data.length; i++) {
      if (data[i].drawdown < 0 && !inDD) { inDD = true; start = data[i].idx; }
      else if (data[i].drawdown === 0 && inDD) { inDD = false; regions.push({ x1: start, x2: data[i].idx }); }
    }
    if (inDD && data.length > 0) regions.push({ x1: start, x2: data[data.length - 1].idx });
    return regions;
  }, [data]);

  return (
    <Card className="p-5 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-bold obsidian-gradient-text">Equity Curve</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Cumulative net P&L across all closed trades</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={showDD ? "default" : "outline"} onClick={() => setShowDD(!showDD)} className="h-8 text-xs">
            Drawdown
          </Button>
          <Button size="sm" variant={showBenchmark ? "default" : "outline"} onClick={() => setShowBenchmark(!showBenchmark)} className="h-8 text-xs">
            Benchmark
          </Button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[320px] flex items-center justify-center text-muted-foreground text-sm">
          No closed trades yet — log a trade to see your curve.
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#A855F7" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#6D28FF" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="ddFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF4D6D" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#FF4D6D" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="idx" stroke="rgba(255,255,255,0.4)" fontSize={11} />
              <YAxis stroke="rgba(255,255,255,0.4)" fontSize={11} tickFormatter={(v) => `$${(v/1000).toFixed(1)}k`} />
              <Tooltip
                contentStyle={{
                  background: "rgba(10,10,18,0.95)",
                  border: "1px solid rgba(168,85,247,0.35)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(v: number, k: string) => [`$${Number(v).toLocaleString()}`, k]}
              />
              {showDD && ddRegions.map((r, i) => (
                <ReferenceArea key={i} x1={r.x1} x2={r.x2} y1={undefined} strokeOpacity={0} fill="#FF4D6D" fillOpacity={0.08} />
              ))}
              {showBenchmark && (
                <Area type="monotone" dataKey="benchmark" stroke="#94a3b8" strokeDasharray="4 4" fill="transparent" strokeWidth={1.5} />
              )}
              <Area type="monotone" dataKey="equity" stroke="#A855F7" strokeWidth={2} fill="url(#eqFill)" />
              <Brush dataKey="idx" height={22} stroke="#6D28FF" fill="rgba(109,40,255,0.15)" travellerWidth={8} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      )}
    </Card>
  );
};
