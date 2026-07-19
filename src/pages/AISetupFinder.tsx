import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { PageHeader } from "@/components/PageHeader";
import { useTrades, type Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Target, TrendingUp, Sparkles, Flame, Award, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A "setup" = (instrument, session bucket, direction).
 * The finder discovers the trader's edge automatically without any manual input.
 */

type Session = "Asia" | "London" | "New York" | "Off-hours";
function sessionOf(d: Date): Session {
  const h = d.getUTCHours();
  if (h >= 0 && h < 7) return "Asia";
  if (h >= 7 && h < 13) return "London";
  if (h >= 13 && h < 21) return "New York";
  return "Off-hours";
}

interface SetupStats {
  key: string;
  instrument: string;
  session: Session;
  direction: "long" | "short";
  count: number;
  wins: number;
  losses: number;
  winRate: number;
  totalPnL: number;
  avgWin: number;
  avgLoss: number;
  expectancy: number;
  profitFactor: number;
  confidence: number; // 0–100
}

function analyzeSetups(trades: Trade[]): SetupStats[] {
  const closed = trades.filter((t) => t.exit_price !== null && t.exit_price !== undefined);
  const groups = new Map<string, Trade[]>();
  for (const t of closed) {
    const dir: "long" | "short" = (t.position_type as "long" | "short") ?? "long";
    const key = `${t.instrument}|${sessionOf(new Date(t.entry_date))}|${dir}`;
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(t);
  }

  const out: SetupStats[] = [];
  for (const [key, items] of groups) {
    if (items.length < 3) continue; // need volume
    const [instrument, sessionRaw, dir] = key.split("|");
    const session = sessionRaw as Session;
    const direction = dir as "long" | "short";
    const pnls = items.map((t) => calculateTradeMetrics(t).pnlNet);
    const wins = pnls.filter((p) => p > 0);
    const losses = pnls.filter((p) => p < 0);
    const total = pnls.reduce((s, p) => s + p, 0);
    const winRate = (wins.length / pnls.length) * 100;
    const avgWin = wins.length ? wins.reduce((s, p) => s + p, 0) / wins.length : 0;
    const avgLoss = losses.length ? Math.abs(losses.reduce((s, p) => s + p, 0) / losses.length) : 0;
    const expectancy = (winRate / 100) * avgWin - (1 - winRate / 100) * avgLoss;
    const grossW = wins.reduce((s, p) => s + p, 0);
    const grossL = Math.abs(losses.reduce((s, p) => s + p, 0));
    const profitFactor = grossL > 0 ? grossW / grossL : grossW > 0 ? 99 : 0;

    // Confidence: sample-size weight × edge quality
    const sampleWeight = Math.min(items.length / 20, 1); // maxes at 20 trades
    const edgeQuality = Math.max(0, Math.min(1, (expectancy > 0 ? 0.5 : 0) + winRate / 200 + Math.min(profitFactor, 3) / 6));
    const confidence = Math.round(sampleWeight * edgeQuality * 100);

    out.push({
      key,
      instrument, session, direction,
      count: items.length,
      wins: wins.length,
      losses: losses.length,
      winRate,
      totalPnL: total,
      avgWin, avgLoss, expectancy, profitFactor, confidence,
    });
  }
  return out;
}

function fmtCash(n: number) {
  const sign = n >= 0 ? "+" : "";
  return `${sign}$${n.toFixed(0)}`;
}

function SetupCard({ setup, rank, label, accent }: { setup: SetupStats; rank: number; label: string; accent: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: rank * 0.05 }}
    >
      <Card className={cn("relative overflow-hidden border-white/10 bg-black/30 backdrop-blur-xl p-5", accent)}>
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-purple-500 to-transparent" />
        <div className="flex items-center justify-between mb-4">
          <div className="text-[10px] uppercase tracking-[0.25em] text-white/40 font-semibold">
            #{rank + 1} · {label}
          </div>
          <div className="px-2 py-0.5 rounded-full text-[10px] bg-primary/15 text-primary font-mono">
            {setup.confidence}% confidence
          </div>
        </div>

        <div className="flex items-baseline gap-3 mb-1">
          <h3 className="text-2xl font-bold text-white/95">{setup.instrument}</h3>
          <span className={cn(
            "text-xs px-2 py-0.5 rounded",
            setup.direction === "long" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
          )}>
            {setup.direction.toUpperCase()}
          </span>
        </div>
        <div className="text-xs text-white/50 mb-4">{setup.session} session · {setup.count} trades</div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/40">Win Rate</div>
            <div className="text-xl font-bold text-white/90 tabular-nums">{setup.winRate.toFixed(0)}%</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/40">Expectancy</div>
            <div className="text-xl font-bold text-emerald-400 tabular-nums">${setup.expectancy.toFixed(0)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/40">Total P&L</div>
            <div className={cn("text-xl font-bold tabular-nums", setup.totalPnL >= 0 ? "text-emerald-400" : "text-red-400")}>
              {fmtCash(setup.totalPnL)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/5 text-xs">
          <div className="flex justify-between">
            <span className="text-white/40">Profit Factor</span>
            <span className="text-white/80 font-mono">{setup.profitFactor.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/40">Avg Win / Loss</span>
            <span className="text-white/80 font-mono">${setup.avgWin.toFixed(0)} / ${setup.avgLoss.toFixed(0)}</span>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

const CATEGORIES = [
  { id: "profitable", label: "Most Profitable", icon: Trophy, sort: (a: SetupStats, b: SetupStats) => b.totalPnL - a.totalPnL, accent: "ring-1 ring-emerald-500/20" },
  { id: "winrate", label: "Highest Win Rate", icon: Target, sort: (a: SetupStats, b: SetupStats) => b.winRate - a.winRate, accent: "ring-1 ring-blue-500/20" },
  { id: "expectancy", label: "Highest Expectancy", icon: TrendingUp, sort: (a: SetupStats, b: SetupStats) => b.expectancy - a.expectancy, accent: "ring-1 ring-purple-500/20" },
  { id: "confidence", label: "Highest Confidence", icon: Award, sort: (a: SetupStats, b: SetupStats) => b.confidence - a.confidence, accent: "ring-1 ring-amber-500/20" },
];

function SetupFinderContent() {
  const { trades, isLoading } = useTrades();
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";
  const [activeCat, setActiveCat] = useState("profitable");

  const setups = useMemo(() => analyzeSetups(trades), [trades]);

  const active = CATEGORIES.find((c) => c.id === activeCat)!;
  const ranked = useMemo(() => [...setups].sort(active.sort).slice(0, 6), [setups, active]);

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <PageHeader title="AI Setup Finder" subtitle="Your edge, discovered automatically" />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          {/* Hero explainer */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-primary/10 via-purple-500/5 to-transparent p-6">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center shadow-lg shadow-primary/25">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white/95">Discover your edge</h2>
                <p className="text-sm text-white/60 mt-1 max-w-2xl">
                  Every trade you log is auto-clustered by instrument, session, and direction.
                  Setups with 3+ trades are scored on win rate, expectancy, profit factor, and sample size —
                  surfacing your real edge, not what you think it is.
                </p>
              </div>
            </div>
          </div>

          {/* Category selector */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCat(c.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 rounded-xl border transition-all text-left",
                    activeCat === c.id
                      ? "border-primary/40 bg-primary/10 text-white"
                      : "border-white/10 bg-black/20 text-white/60 hover:border-white/20 hover:text-white/80"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider opacity-60">Category</div>
                    <div className="text-sm font-semibold truncate">{c.label}</div>
                  </div>
                  {activeCat === c.id && <ChevronRight className="w-4 h-4 ml-auto shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Results */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-52 w-full" />)}
            </div>
          ) : ranked.length === 0 ? (
            <Card className="border-white/10 bg-black/30 p-12 text-center">
              <Flame className="w-12 h-12 mx-auto text-white/20 mb-4" />
              <h3 className="text-lg font-semibold text-white/80 mb-1">Not enough data yet</h3>
              <p className="text-sm text-white/50 max-w-md mx-auto">
                Log at least 3 trades on the same instrument + session + direction to discover your edge.
                The AI needs volume to find real patterns.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ranked.map((setup, idx) => (
                <SetupCard key={setup.key} setup={setup} rank={idx} label={active.label} accent={active.accent} />
              ))}
            </div>
          )}

          <div className="text-xs text-white/40 text-center pt-4">
            {setups.length} qualified setups analyzed · Minimum 3 trades per cluster
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AISetupFinder() {
  return (
    <SidebarStateProvider>
      <SetupFinderContent />
    </SidebarStateProvider>
  );
}
