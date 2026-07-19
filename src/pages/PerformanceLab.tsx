import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { PageHeader } from "@/components/PageHeader";
import { useTrades } from "@/hooks/useTrades";
import { computePerformanceLab, runMonteCarlo } from "@/utils/performanceLab";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Beaker, RefreshCw, TrendingUp, Info } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip, ReferenceLine } from "recharts";
import { cn } from "@/lib/utils";

const METRIC_META: Record<string, { label: string; help: string; format: (v: number) => string; good?: (v: number) => boolean }> = {
  sharpe:         { label: "Sharpe Ratio",     help: "Risk-adjusted return. >1 is good, >2 excellent.", format: (v) => v.toFixed(2), good: (v) => v > 1 },
  sortino:        { label: "Sortino Ratio",    help: "Like Sharpe but penalizes only downside volatility.", format: (v) => v.toFixed(2), good: (v) => v > 1 },
  calmar:         { label: "Calmar Ratio",     help: "Total return / max drawdown %. >3 is elite.", format: (v) => v.toFixed(2), good: (v) => v > 1 },
  recoveryFactor: { label: "Recovery Factor",  help: "Total P&L / max drawdown. Higher is better.", format: (v) => v.toFixed(2), good: (v) => v > 2 },
  kelly:          { label: "Kelly %",          help: "Optimal fraction of capital to risk per trade. Use 25–50% of Kelly for safety.", format: (v) => `${v.toFixed(1)}%`, good: (v) => v > 0 },
  riskOfRuin:     { label: "Risk of Ruin",     help: "Probability of losing your account at 2% per trade.", format: (v) => `${v.toFixed(1)}%`, good: (v) => v < 5 },
  expectancy:     { label: "Expectancy",       help: "Average $ expected per trade.", format: (v) => `$${v.toFixed(0)}`, good: (v) => v > 0 },
  profitFactor:   { label: "Profit Factor",    help: "Gross wins / gross losses. >1.5 is solid.", format: (v) => v.toFixed(2), good: (v) => v > 1.5 },
  maxDrawdownPct: { label: "Max Drawdown",     help: "Largest peak-to-trough equity drop.", format: (v) => `${v.toFixed(1)}%`, good: (v) => v < 20 },
  cagr:           { label: "CAGR",             help: "Compound annual growth rate.", format: (v) => `${v.toFixed(1)}%`, good: (v) => v > 0 },
};

function MetricTile({ id, value }: { id: string; value: number }) {
  const m = METRIC_META[id];
  const isGood = m.good ? m.good(value) : true;
  return (
    <Card className="border-white/10 bg-black/30 backdrop-blur-xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-semibold">{m.label}</div>
        <div title={m.help}><Info className="w-3 h-3 text-white/30" /></div>
      </div>
      <div className={cn("text-3xl font-bold tabular-nums", isGood ? "text-emerald-400" : "text-red-400")}>
        {m.format(value)}
      </div>
      <div className="text-[10px] text-white/40 mt-2 leading-relaxed">{m.help}</div>
    </Card>
  );
}

function PerformanceLabContent() {
  const { trades } = useTrades();
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";
  const [seed, setSeed] = useState(0);

  const metrics = useMemo(() => computePerformanceLab(trades), [trades]);
  const mc = useMemo(() => runMonteCarlo(trades, 10000, 500, 100), [trades, seed]);

  const chartData = useMemo(() => {
    if (!mc.paths.length) return [];
    const points: any[] = [];
    const horizon = mc.paths[0].length;
    for (let i = 0; i < horizon; i++) {
      const row: any = { i };
      mc.paths.forEach((p, idx) => (row[`p${idx}`] = p[i]));
      points.push(row);
    }
    return points;
  }, [mc]);

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <PageHeader title="Performance Lab" subtitle="Institutional-grade analytics" />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          {/* Hero */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-purple-500/10 via-primary/5 to-transparent p-6">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center shadow-lg shadow-primary/25">
                <Beaker className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white/95">Quant-grade performance metrics</h2>
                <p className="text-sm text-white/60 mt-1 max-w-2xl">
                  The same metrics hedge funds use to evaluate strategies — Sharpe, Sortino, Calmar, Kelly,
                  Monte Carlo — computed directly from your trade history.
                </p>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-white/40">Analyzed</div>
                <div className="text-2xl font-bold text-white/90 tabular-nums">{metrics.totalTrades}</div>
                <div className="text-[10px] text-white/40">closed trades</div>
              </div>
            </div>
          </motion.div>

          {/* Risk-adjusted ratios */}
          <section>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3">Risk-Adjusted Ratios</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <MetricTile id="sharpe" value={metrics.sharpe} />
              <MetricTile id="sortino" value={metrics.sortino} />
              <MetricTile id="calmar" value={metrics.calmar} />
              <MetricTile id="recoveryFactor" value={metrics.recoveryFactor} />
            </div>
          </section>

          {/* Sizing & survival */}
          <section>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3">Sizing & Survival</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <MetricTile id="kelly" value={metrics.kelly} />
              <MetricTile id="riskOfRuin" value={metrics.riskOfRuin} />
              <MetricTile id="maxDrawdownPct" value={metrics.maxDrawdownPct} />
              <MetricTile id="cagr" value={metrics.cagr} />
            </div>
          </section>

          {/* Edge */}
          <section>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3">Edge Characteristics</h3>
            <div className="grid grid-cols-2 md:grid-cols-2 gap-3">
              <MetricTile id="expectancy" value={metrics.expectancy} />
              <MetricTile id="profitFactor" value={metrics.profitFactor} />
            </div>
          </section>

          {/* Monte Carlo */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider">Monte Carlo Simulation</h3>
                <p className="text-xs text-white/40 mt-1">500 resampled paths · 100 trades ahead</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setSeed((s) => s + 1)}>
                <RefreshCw className="w-3 h-3 mr-2" /> Re-run
              </Button>
            </div>

            <Card className="border-white/10 bg-black/30 backdrop-blur-xl p-5">
              {mc.paths.length === 0 ? (
                <div className="py-12 text-center text-white/50 text-sm">
                  Need at least 5 closed trades to run Monte Carlo.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-white/40">Median</div>
                      <div className="text-xl font-bold text-white/90 tabular-nums">${mc.median.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-white/40">5th Percentile</div>
                      <div className="text-xl font-bold text-red-400 tabular-nums">${mc.p5.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-white/40">95th Percentile</div>
                      <div className="text-xl font-bold text-emerald-400 tabular-nums">${mc.p95.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-white/40">Ruin Probability</div>
                      <div className={cn("text-xl font-bold tabular-nums", mc.ruinProbability < 5 ? "text-emerald-400" : "text-red-400")}>
                        {mc.ruinProbability.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  <div className="h-80 -mx-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <XAxis dataKey="i" hide />
                        <YAxis tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                        <Tooltip
                          contentStyle={{ background: "rgba(0,0,0,0.8)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8 }}
                          formatter={(v: any) => [`$${Number(v).toFixed(0)}`, "Equity"]}
                          labelFormatter={(l) => `Trade ${l}`}
                        />
                        <ReferenceLine y={10000} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                        {mc.paths.map((_, idx) => (
                          <Line
                            key={idx}
                            type="monotone"
                            dataKey={`p${idx}`}
                            stroke={`hsla(${260 + (idx % 30)}, 70%, 60%, 0.3)`}
                            strokeWidth={1}
                            dot={false}
                            isAnimationActive={false}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex items-center gap-2 mt-4 text-xs text-white/50">
                    <TrendingUp className="w-3 h-3" />
                    Worst simulated drawdown: <span className="text-white/80 font-mono">{mc.worstDrawdown.toFixed(1)}%</span>
                  </div>
                </>
              )}
            </Card>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function PerformanceLab() {
  return (
    <SidebarStateProvider>
      <PerformanceLabContent />
    </SidebarStateProvider>
  );
}
