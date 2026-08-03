import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { JellyBlobMascot } from "feral-blob";
import "feral-blob/blob.css";
import {
  LayoutDashboard,
  PlayCircle,
  Brain,
  NotebookPen,
  TrendingUp,
  Pause,
  SkipForward,
  SkipBack,
} from "lucide-react";

type TabId = "command" | "replay" | "coach" | "journal";

const TABS: { id: TabId; label: string; icon: typeof LayoutDashboard; blurb: string }[] = [
  { id: "command", label: "Command Center", icon: LayoutDashboard, blurb: "Equity, drawdown and expectancy in one glance." },
  { id: "replay", label: "Trade Replay", icon: PlayCircle, blurb: "Re-run any trade candle by candle." },
  { id: "coach", label: "AI Coach", icon: Brain, blurb: "Behavioural feedback on every execution." },
  { id: "journal", label: "Smart Journal", icon: NotebookPen, blurb: "Charts, notes and psychology, auto-synced." },
];

/** deterministic pseudo series so the preview looks alive but never jitters between renders */
const series = (seed: number, n: number) => {
  let v = 50;
  return Array.from({ length: n }, (_, i) => {
    v += Math.sin((i + seed) * 0.7) * 6 + Math.cos((i + seed) * 0.21) * 4 + 1.6;
    return v;
  });
};

const EquityCurve = () => {
  const pts = useMemo(() => series(3, 46), []);
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const path = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${(i / (pts.length - 1)) * 100} ${40 - ((p - min) / (max - min)) * 34}`)
    .join(" ");

  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="w-full h-28">
      <defs>
        <linearGradient id="pf-eq" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d={`${path} L 100 40 L 0 40 Z`}
        fill="url(#pf-eq)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      />
      <motion.path
        d={path}
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="0.7"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.6, ease: "easeInOut" }}
      />
    </svg>
  );
};

const Candles = ({ revealed }: { revealed: number }) => {
  const base = useMemo(() => series(11, 34), []);
  return (
    <svg viewBox="0 0 100 44" preserveAspectRatio="none" className="w-full h-40">
      {base.map((v, i) => {
        const x = (i / base.length) * 100 + 1;
        const h = 3 + Math.abs(Math.sin(i * 1.3)) * 7;
        const y = 40 - ((v - Math.min(...base)) / (Math.max(...base) - Math.min(...base))) * 30 - h / 2;
        const up = i % 3 !== 1;
        const visible = i <= revealed;
        return (
          <g key={i} opacity={visible ? 1 : 0.08} style={{ transition: "opacity .25s" }}>
            <rect x={x + 0.9} y={y - 2} width="0.35" height={h + 4} fill={up ? "hsl(var(--success))" : "hsl(var(--destructive))"} opacity="0.7" />
            <rect x={x} y={y} width="2.1" height={h} rx="0.3" fill={up ? "hsl(var(--success))" : "hsl(var(--destructive))"} />
          </g>
        );
      })}
    </svg>
  );
};

const Stat = ({ label, value, tone = "text-foreground" }: { label: string; value: string; tone?: string }) => (
  <div className="rounded-xl border border-border/40 bg-background/40 backdrop-blur-sm p-3">
    <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70">{label}</p>
    <p className={`text-lg font-semibold mt-1 tabular-nums ${tone}`}>{value}</p>
  </div>
);

export const LiveProductPreview = () => {
  const [tab, setTab] = useState<TabId>("command");
  const [revealed, setRevealed] = useState(10);

  useEffect(() => {
    if (tab !== "replay") return;
    const t = setInterval(() => setRevealed((r) => (r >= 33 ? 8 : r + 1)), 220);
    return () => clearInterval(t);
  }, [tab]);

  const active = TABS.find((t) => t.id === tab)!;

  return (
    <section className="relative container mx-auto px-4 lg:pl-20 py-16">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground/70">Inside Pipfolio</p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mt-2">
            The real product, <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">not a mockup</span>
          </h2>
          <p className="text-muted-foreground mt-3">{active.blurb}</p>
        </div>

        {/* Tab rail */}
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-colors border ${
                tab === t.id
                  ? "border-primary/50 text-foreground bg-primary/10"
                  : "border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted/40"
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Window */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-xl overflow-hidden shadow-2xl shadow-primary/10"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-border/40 bg-muted/20">
            <span className="w-2.5 h-2.5 rounded-full bg-destructive/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-success/70" />
            <span className="ml-3 text-xs text-muted-foreground font-mono">pipfolio / {active.label.toLowerCase()}</span>
          </div>

          <div className="p-5 md:p-7 min-h-[380px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                {tab === "command" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <Stat label="Net P&L" value="+$18,420" tone="text-success" />
                      <Stat label="Win rate" value="64.2%" tone="text-primary" />
                      <Stat label="Profit factor" value="2.31" />
                      <Stat label="Max DD" value="-4.8%" tone="text-destructive" />
                    </div>
                    <div className="rounded-xl border border-border/40 bg-background/30 p-4">
                      <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                        <TrendingUp className="w-3.5 h-3.5" /> Equity curve · last 90 days
                      </div>
                      <EquityCurve />
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {Array.from({ length: 35 }).map((_, i) => {
                        const s = Math.sin(i * 2.7);
                        return (
                          <div
                            key={i}
                            className="aspect-square rounded-[4px]"
                            style={{
                              background:
                                s > 0.3
                                  ? `hsl(var(--success) / ${0.25 + s * 0.5})`
                                  : s < -0.4
                                  ? `hsl(var(--destructive) / ${0.2 + Math.abs(s) * 0.4})`
                                  : "hsl(var(--muted) / 0.35)",
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {tab === "replay" && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-border/40 bg-background/30 p-4">
                      <Candles revealed={revealed} />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-border/40 bg-background/30 px-4 py-3">
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <SkipBack className="w-4 h-4" />
                        <Pause className="w-4 h-4 text-primary" />
                        <SkipForward className="w-4 h-4" />
                        <span className="text-xs font-mono">4x · M15</span>
                      </div>
                      <div className="text-xs font-mono text-success">Floating P&L +$312.40</div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <Stat label="Entry" value="1.0842" />
                      <Stat label="Stop" value="1.0818" tone="text-destructive" />
                      <Stat label="Target" value="1.0910" tone="text-success" />
                    </div>
                  </div>
                )}

                {tab === "coach" && (
                  <div className="grid md:grid-cols-[220px_1fr] gap-6 items-center">
                    <div className="flex flex-col items-center gap-3">
                      <span className="block w-28 [&>svg]:w-full [&>svg]:h-auto"><JellyBlobMascot mood="hmm" /></span>
                      <span className="text-xs text-muted-foreground">Poke me — I'm your coach</span>
                    </div>
                    <div className="space-y-3">
                      {[
                        { t: "Revenge trading detected", d: "3 entries within 8 minutes after a -1.2R loss. Cost: -$640.", tone: "border-destructive/30 bg-destructive/5" },
                        { t: "Your edge is London opens", d: "68% win rate on EURUSD between 07:00–09:00 UTC.", tone: "border-success/30 bg-success/5" },
                        { t: "Oversized on Fridays", d: "Average risk jumps 1.8x. Cap it at 1R to smooth the curve.", tone: "border-primary/30 bg-primary/5" },
                      ].map((i) => (
                        <div key={i.t} className={`rounded-xl border p-4 ${i.tone}`}>
                          <p className="text-sm font-semibold">{i.t}</p>
                          <p className="text-xs text-muted-foreground mt-1">{i.d}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tab === "journal" && (
                  <div className="space-y-3">
                    {[
                      { s: "XAUUSD", d: "Long · London", r: "+2.4R", ok: true },
                      { s: "EURUSD", d: "Short · NY", r: "-1.0R", ok: false },
                      { s: "BTCUSD", d: "Long · Asia", r: "+1.6R", ok: true },
                      { s: "GBPJPY", d: "Short · London", r: "+0.8R", ok: true },
                    ].map((t) => (
                      <div key={t.s} className="flex items-center justify-between rounded-xl border border-border/40 bg-background/30 px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
                            {t.s.slice(0, 3)}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{t.s}</p>
                            <p className="text-xs text-muted-foreground">{t.d}</p>
                          </div>
                        </div>
                        <span className={`text-sm font-semibold tabular-nums ${t.ok ? "text-success" : "text-destructive"}`}>{t.r}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
