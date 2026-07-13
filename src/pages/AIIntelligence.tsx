import { useMemo, useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTrades } from "@/hooks/useTrades";
import {
  buildCoachContext,
  calculateBehavioralScores,
  detectPatterns,
  detectTilt,
  calculateTradeDNA,
} from "@/utils/aiIntelligence";
import { calculateAdvancedMetrics } from "@/utils/advancedMetrics";
import { BehavioralRadar } from "@/components/ai/BehavioralRadar";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Brain, LayoutGrid, Calendar, Eye, Fingerprint, AlertTriangle,
  MessageCircle, Sparkles, Send, ShieldAlert, Flame, TrendingUp, TrendingDown,
  Activity, Zap, Lock, Target, Download, RefreshCw,
} from "lucide-react";
import { useRiskLockdown } from "@/hooks/useRiskLockdown";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutGrid },
  { key: "behavior", label: "Behavioral Score", icon: Brain },
  { key: "weekly", label: "Weekly Summary", icon: Calendar },
  { key: "patterns", label: "Patterns", icon: Eye },
  { key: "dna", label: "Trade DNA", icon: Fingerprint },
  { key: "tilt", label: "Tilt Warning", icon: AlertTriangle },
  { key: "coach", label: "AI Coach", icon: MessageCircle },
] as const;

type TabKey = typeof TABS[number]["key"];
type Msg = { role: "user" | "assistant"; content: string };

const GlassCard = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`pf-glass-card ${className}`}>{children}</div>
);

// ─────────────────────────────────────────────── OVERVIEW
const OverviewTab = ({ onGoto }: { onGoto: (t: TabKey) => void }) => {
  const { trades } = useTrades();
  const scores = useMemo(() => calculateBehavioralScores(trades), [trades]);
  const tilt = useMemo(() => detectTilt(trades), [trades]);
  const patterns = useMemo(() => detectPatterns(trades), [trades]);
  const dna = useMemo(() => calculateTradeDNA(trades), [trades]);
  const m = useMemo(() => calculateAdvancedMetrics(trades), [trades]);

  const scoreColor = scores.overall >= 75 ? "#10B981" : scores.overall >= 50 ? "#F59E0B" : "#EF4444";
  const tiltColor = tilt.level === "safe" ? "#10B981" : tilt.level === "caution" ? "#F59E0B" : "#EF4444";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Trader score hero */}
      <GlassCard className="p-6 lg:col-span-2">
        <div className="flex items-center gap-2 mb-4 text-xs uppercase tracking-widest text-white/50">
          <Sparkles className="w-3.5 h-3.5" /> Overall Trader Score
        </div>
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="relative w-40 h-40 shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
              <motion.circle
                cx="50" cy="50" r="42" fill="none" stroke={scoreColor} strokeWidth="10"
                strokeLinecap="round" strokeDasharray={264}
                initial={{ strokeDashoffset: 264 }}
                animate={{ strokeDashoffset: 264 - (264 * scores.overall) / 100 }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-bold kpi-num" style={{ color: scoreColor }}>{scores.overall}</span>
              <span className="text-[10px] text-white/50 uppercase tracking-wider">/ 100</span>
            </div>
          </div>
          <div className="flex-1 w-full">
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                ["Discipline", scores.discipline],
                ["Consistency", scores.consistency],
                ["Risk", scores.risk],
                ["Execution", scores.execution],
                ["Patience", scores.patience],
                ["Focus", scores.focus],
                ["Psychology", scores.psychology],
              ].map(([k, v]) => (
                <div key={k as string}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-white/60">{k}</span>
                    <span className="text-white/90 font-semibold">{v}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: "linear-gradient(90deg,#8B5CF6,#A78BFA)" }}
                      initial={{ width: 0 }}
                      animate={{ width: `${v}%` }}
                      transition={{ duration: 0.8 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Tilt */}
      <GlassCard className="p-6 cursor-pointer" >
        <button className="w-full text-left" onClick={() => onGoto("tilt")}>
          <div className="flex items-center gap-2 mb-3 text-xs uppercase tracking-widest text-white/50">
            <AlertTriangle className="w-3.5 h-3.5" /> Tilt Status
          </div>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-3 h-3 rounded-full" style={{ background: tiltColor, boxShadow: `0 0 12px ${tiltColor}` }} />
            <span className="text-2xl font-bold" style={{ color: tiltColor }}>
              {tilt.level.toUpperCase()}
            </span>
            <span className="text-white/50 text-sm">score {tilt.score}</span>
          </div>
          <p className="text-sm text-white/70 leading-relaxed">{tilt.recommendation}</p>
          {tilt.signals.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tilt.signals.slice(0, 3).map(s => (
                <span key={s.type} className="px-2 py-0.5 rounded-md text-[11px] bg-white/5 border border-white/10 text-white/80">
                  {s.label}
                </span>
              ))}
            </div>
          )}
        </button>
      </GlassCard>

      {/* Quick stats */}
      <GlassCard className="p-5">
        <div className="text-xs uppercase tracking-widest text-white/50 mb-3">Archetype</div>
        <div className="flex items-center gap-3">
          <Fingerprint className="w-8 h-8 text-[#A78BFA]" />
          <div>
            <div className="text-xl font-bold text-white/95">{dna.archetype}</div>
            <div className="text-xs text-white/50">Aggressiveness {dna.aggressivenessScore}/100</div>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="text-xs uppercase tracking-widest text-white/50 mb-3">Patterns Detected</div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold kpi-num text-white">{patterns.length}</span>
          <span className="text-xs text-white/50">
            {patterns.filter(p => p.severity === "high").length} high severity
          </span>
        </div>
        <button className="mt-3 text-xs text-[#A78BFA] hover:text-[#C4B5FD]" onClick={() => onGoto("patterns")}>
          View all →
        </button>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="text-xs uppercase tracking-widest text-white/50 mb-3">This Month</div>
        <div className="flex items-center gap-2">
          {m.netProfit >= 0 ? <TrendingUp className="w-5 h-5 text-emerald-400" /> : <TrendingDown className="w-5 h-5 text-red-400" />}
          <span className={`text-2xl font-bold kpi-num ${m.netProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {m.netProfit >= 0 ? "+" : ""}${m.netProfit.toFixed(0)}
          </span>
        </div>
        <div className="text-xs text-white/50 mt-1">{m.winRate.toFixed(0)}% WR · PF {m.profitFactor.toFixed(2)}</div>
      </GlassCard>
    </div>
  );
};

// ─────────────────────────────────────────────── BEHAVIORAL SCORE
const BehavioralTab = () => {
  const { trades } = useTrades();
  const scores = useMemo(() => calculateBehavioralScores(trades), [trades]);
  const rows: [string, number, string][] = [
    ["Discipline", scores.discipline, "Following your plan, using stops, avoiding revenge trades."],
    ["Consistency", scores.consistency, "How stable your daily P&L is around the mean."],
    ["Risk", scores.risk, "Profit factor and drawdown control."],
    ["Execution", scores.execution, "Win rate and average reward-to-risk."],
    ["Patience", scores.patience, "How long you hold trades vs. scalping impulsively."],
    ["Focus", scores.focus, "Overtrading discipline — quality over quantity."],
    ["Psychology", scores.psychology, "Emotional state distribution across trades."],
  ];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <GlassCard className="p-6">
        <div className="text-xs uppercase tracking-widest text-white/50 mb-3">Behavioral Radar</div>
        <BehavioralRadar scores={scores} />
        <div className="text-center mt-2">
          <span className="text-4xl font-bold kpi-num text-white">{scores.overall}</span>
          <span className="text-sm text-white/50 ml-2">/ 100 Trader Score</span>
        </div>
      </GlassCard>
      <GlassCard className="p-6 space-y-3">
        {rows.map(([label, value, help]) => {
          const color = value >= 75 ? "#10B981" : value >= 50 ? "#F59E0B" : "#EF4444";
          return (
            <div key={label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-white/90 font-medium">{label}</span>
                <span className="text-sm font-bold" style={{ color }}>{value}</span>
              </div>
              <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${color}, ${color}aa)` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${value}%` }}
                  transition={{ duration: 0.9 }}
                />
              </div>
              <div className="text-[11px] text-white/40 mt-1">{help}</div>
            </div>
          );
        })}
      </GlassCard>
    </div>
  );
};

// ─────────────────────────────────────────────── WEEKLY SUMMARY
const WeeklyTab = () => {
  const { trades } = useTrades();
  const [summary, setSummary] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const weekTrades = useMemo(() => {
    const now = new Date();
    const start = new Date(now); start.setDate(now.getDate() - 7);
    return trades.filter(t => new Date(t.entry_date) >= start && t.exit_price !== null);
  }, [trades]);

  const stats = useMemo(() => calculateAdvancedMetrics(weekTrades), [weekTrades]);
  const patterns = useMemo(() => detectPatterns(weekTrades), [weekTrades]);

  const generate = async () => {
    setLoading(true);
    setError(null);
    setSummary("");
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const context = buildCoachContext(weekTrades);
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-coach-chat`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        signal: ctrl.signal,
        body: JSON.stringify({
          context,
          messages: [{ role: "user", content: "Write a concise weekly performance report. Include: 1) Headline for the week (one line), 2) Top 3 wins, 3) Top 3 mistakes, 4) Behavioral read, 5) Action plan for next week (3 bullets). Use markdown headings." }],
        }),
      });
      if (res.status === 429) throw new Error("AI rate limit reached. Please wait a minute and try again.");
      if (res.status === 402) throw new Error("AI credits exhausted. Add credits in your workspace billing.");
      if (!res.ok || !res.body) throw new Error(`Report failed (${res.status}). Please retry.`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "", out = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n"); buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const p = line.slice(5).trim();
          if (p === "[DONE]") continue;
          try {
            const j = JSON.parse(p);
            const d = j.choices?.[0]?.delta?.content;
            if (d) { out += d; setSummary(out); }
          } catch { /* ignore */ }
        }
      }
      if (!out.trim()) throw new Error("The AI returned an empty response. Please retry.");
    } catch (e: any) {
      if (e.name === "AbortError") return;
      const msg = e.message || "Unknown error";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = async () => {
    if (!summary) return;
    setExporting(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 48;
      const now = new Date();
      doc.setFillColor(9, 9, 11);
      doc.rect(0, 0, pageW, pageH, "F");
      doc.setTextColor(196, 181, 253);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("Pipfolio AI · Weekly Report", margin, margin + 8);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(160, 160, 180);
      doc.text(`Generated ${now.toLocaleString()}`, margin, margin + 28);

      const kpis = [
        ["Trades", String(stats.totalTrades)],
        ["Net P&L", `${stats.netProfit >= 0 ? "+" : ""}$${stats.netProfit.toFixed(0)}`],
        ["Win Rate", `${stats.winRate.toFixed(0)}%`],
        ["Profit Factor", stats.profitFactor.toFixed(2)],
      ];
      let x = margin;
      const cardW = (pageW - margin * 2 - 12 * 3) / 4;
      const cardY = margin + 52;
      kpis.forEach(([k, v]) => {
        doc.setFillColor(24, 24, 32);
        doc.roundedRect(x, cardY, cardW, 56, 8, 8, "F");
        doc.setTextColor(160, 160, 180);
        doc.setFontSize(9);
        doc.text(k, x + 12, cardY + 18);
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text(v, x + 12, cardY + 40);
        doc.setFont("helvetica", "normal");
        x += cardW + 12;
      });

      doc.setTextColor(230, 230, 240);
      doc.setFontSize(11);
      const bodyY = cardY + 84;
      const wrapped = doc.splitTextToSize(summary.replace(/[#*`_>]/g, ""), pageW - margin * 2);
      doc.text(wrapped, margin, bodyY);

      doc.save(`pipfolio-weekly-report-${now.toISOString().slice(0, 10)}.pdf`);
      toast.success("PDF report downloaded");
    } catch (e: any) {
      toast.error(e.message || "Failed to build PDF");
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => () => abortRef.current?.abort(), []);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <GlassCard className="p-4 min-h-[86px]">
          <div className="text-[10px] uppercase tracking-widest text-white/50">Trades</div>
          <div className="text-2xl font-bold kpi-num text-white mt-1">{stats.totalTrades}</div>
        </GlassCard>
        <GlassCard className="p-4 min-h-[86px]">
          <div className="text-[10px] uppercase tracking-widest text-white/50">Net P&L</div>
          <div className={`text-2xl font-bold kpi-num mt-1 ${stats.netProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {stats.netProfit >= 0 ? "+" : ""}${stats.netProfit.toFixed(0)}
          </div>
        </GlassCard>
        <GlassCard className="p-4 min-h-[86px]">
          <div className="text-[10px] uppercase tracking-widest text-white/50">Win Rate</div>
          <div className="text-2xl font-bold kpi-num text-white mt-1">{stats.winRate.toFixed(0)}%</div>
        </GlassCard>
        <GlassCard className="p-4 min-h-[86px]">
          <div className="text-[10px] uppercase tracking-widest text-white/50">Profit Factor</div>
          <div className="text-2xl font-bold kpi-num text-white mt-1">{stats.profitFactor.toFixed(2)}</div>
        </GlassCard>
      </div>

      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-white/95">AI Weekly Report</h3>
            <p className="text-xs text-white/50">Powered by Pipfolio AI · Last 7 days</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={generate} disabled={loading || weekTrades.length === 0}
              className="bg-gradient-to-r from-[#8B5CF6] to-[#6D28FF] text-white">
              {loading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              {loading ? "Analyzing…" : summary ? "Regenerate" : "Generate Report"}
            </Button>
            <Button variant="outline" onClick={downloadPdf} disabled={!summary || loading || exporting}
              className="border-white/10 bg-white/[0.02] text-white hover:bg-white/[0.05]">
              <Download className="w-4 h-4 mr-2" />
              {exporting ? "Building PDF…" : "Download PDF"}
            </Button>
          </div>
        </div>

        <div ref={reportRef} className="min-h-[240px]">
          {weekTrades.length === 0 ? (
            <p className="text-sm text-white/50">No trades in the last 7 days.</p>
          ) : error && !summary ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm">
              <div className="text-red-300 font-semibold mb-1">Report failed</div>
              <div className="text-white/70">{error}</div>
              <Button size="sm" variant="outline" onClick={generate} className="mt-3 border-red-500/30 text-red-300">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
              </Button>
            </div>
          ) : loading && !summary ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-1/3 bg-white/[0.04]" />
              <Skeleton className="h-3 w-full bg-white/[0.04]" />
              <Skeleton className="h-3 w-11/12 bg-white/[0.04]" />
              <Skeleton className="h-3 w-4/5 bg-white/[0.04]" />
              <Skeleton className="h-4 w-1/4 bg-white/[0.04] mt-4" />
              <Skeleton className="h-3 w-full bg-white/[0.04]" />
              <Skeleton className="h-3 w-3/4 bg-white/[0.04]" />
            </div>
          ) : summary ? (
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap text-white/85 leading-relaxed">
              {summary}
              {loading && <span className="inline-block ml-1 w-2 h-4 bg-[#A78BFA] animate-pulse align-middle" />}
            </div>
          ) : (
            <p className="text-sm text-white/50">Click Generate Report to get your AI-driven weekly breakdown.</p>
          )}
        </div>

        {patterns.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/5">
            <div className="text-xs uppercase tracking-widest text-white/50 mb-2">Patterns this week</div>
            <div className="flex flex-wrap gap-1.5">
              {patterns.map(p => (
                <span key={p.id} className="px-2 py-0.5 rounded-md text-[11px] bg-white/5 border border-white/10 text-white/80">
                  {p.title}
                </span>
              ))}
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
};

// ─────────────────────────────────────────────── PATTERNS
const PatternsTab = () => {
  const { trades } = useTrades();
  const patterns = useMemo(() => detectPatterns(trades), [trades]);
  const sevColor = (s: string) => s === "high" ? "#EF4444" : s === "medium" ? "#F59E0B" : "#8B5CF6";

  if (patterns.length === 0) {
    return (
      <GlassCard className="p-8 text-center">
        <Eye className="w-10 h-10 text-[#A78BFA] mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white/90 mb-1">No harmful patterns detected</h3>
        <p className="text-sm text-white/50">Keep journaling. Patterns appear once you log more trades with tags.</p>
      </GlassCard>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {patterns.map((p, i) => (
        <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
          <GlassCard className="p-5 h-full">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: `${sevColor(p.severity)}22`, border: `1px solid ${sevColor(p.severity)}44` }}>
                  <Flame className="w-4 h-4" style={{ color: sevColor(p.severity) }} />
                </div>
                <h4 className="font-bold text-white/95">{p.title}</h4>
              </div>
              <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded"
                style={{ background: `${sevColor(p.severity)}18`, color: sevColor(p.severity) }}>
                {p.severity}
              </span>
            </div>
            <p className="text-sm text-white/70 leading-relaxed mb-3">{p.description}</p>
            <div className="text-xs text-white/50 mb-3">{p.metric}</div>
            <div className="pt-3 border-t border-white/5">
              <div className="text-[10px] uppercase tracking-widest text-[#A78BFA] mb-1">Fix</div>
              <p className="text-sm text-white/85">{p.suggestion}</p>
            </div>
          </GlassCard>
        </motion.div>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────── TRADE DNA
const TradeDNATab = () => {
  const { trades } = useTrades();
  const dna = useMemo(() => calculateTradeDNA(trades), [trades]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <GlassCard className="p-6 lg:col-span-2">
        <div className="text-xs uppercase tracking-widest text-white/50 mb-2">Your Archetype</div>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,rgba(139,92,246,0.35),rgba(109,40,255,0.15))" }}>
            <Fingerprint className="w-8 h-8 text-[#C4B5FD]" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-white/95">{dna.archetype}</h2>
            <p className="text-sm text-white/50">A signature built from your history</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-white/50">Best Session</div>
            <div className="text-lg font-bold text-white/95 capitalize">{dna.bestSession}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-white/50">Worst Session</div>
            <div className="text-lg font-bold text-white/95 capitalize">{dna.worstSession}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-white/50">Avg Hold</div>
            <div className="text-lg font-bold text-white/95">{dna.avgHoldMin} min</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-white/50">Direction</div>
            <div className="text-lg font-bold text-white/95 capitalize">{dna.preferredDirection}</div>
          </div>
        </div>
        <div className="mt-6">
          <div className="text-[10px] uppercase tracking-widest text-white/50 mb-1">Aggressiveness</div>
          <div className="flex items-center gap-3">
            <Progress value={dna.aggressivenessScore} className="h-2" />
            <span className="text-sm font-bold text-white/90">{dna.aggressivenessScore}</span>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="text-xs uppercase tracking-widest text-emerald-400 mb-3 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" /> Strengths
        </div>
        {dna.strengths.length === 0
          ? <p className="text-sm text-white/50">Log more trades to reveal strengths.</p>
          : <ul className="space-y-2">
              {dna.strengths.map(s => (
                <li key={s} className="text-sm text-white/85 flex gap-2">
                  <span className="text-emerald-400">✓</span>{s}
                </li>
              ))}
            </ul>}
        <div className="text-xs uppercase tracking-widest text-red-400 mt-5 mb-3 flex items-center gap-1.5">
          <TrendingDown className="w-3.5 h-3.5" /> Weaknesses
        </div>
        {dna.weaknesses.length === 0
          ? <p className="text-sm text-white/50">No major weaknesses right now.</p>
          : <ul className="space-y-2">
              {dna.weaknesses.map(w => (
                <li key={w} className="text-sm text-white/85 flex gap-2">
                  <span className="text-red-400">!</span>{w}
                </li>
              ))}
            </ul>}
      </GlassCard>
    </div>
  );
};

// ─────────────────────────────────────────────── TILT
const TiltTab = () => {
  const { trades } = useTrades();
  const tilt = useMemo(() => detectTilt(trades), [trades]);
  const [locked, setLocked] = useState(() => localStorage.getItem("pf_risk_lockdown") === "1");

  const enableLockdown = () => {
    localStorage.setItem("pf_risk_lockdown", "1");
    localStorage.setItem("pf_risk_lockdown_until", String(Date.now() + 24 * 60 * 60 * 1000));
    setLocked(true);
    toast.success("Risk Lockdown enabled for 24 hours. Trade entry buttons will be blocked.");
  };
  const releaseLockdown = () => {
    localStorage.removeItem("pf_risk_lockdown");
    localStorage.removeItem("pf_risk_lockdown_until");
    setLocked(false);
    toast.info("Risk Lockdown released.");
  };

  const color = tilt.level === "safe" ? "#10B981" : tilt.level === "caution" ? "#F59E0B" : "#EF4444";

  return (
    <div className="space-y-4">
      <GlassCard className="p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center relative"
            style={{ background: `${color}18`, border: `1px solid ${color}44`, boxShadow: `0 0 30px ${color}33` }}>
            <ShieldAlert className="w-10 h-10" style={{ color }} />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-widest text-white/50 mb-1">Tilt Level</div>
            <h2 className="text-3xl font-bold" style={{ color }}>{tilt.level.toUpperCase()}</h2>
            <p className="text-sm text-white/70 mt-1">{tilt.recommendation}</p>
          </div>
          <div className="w-full md:w-56">
            <div className="text-[10px] uppercase tracking-widest text-white/50 mb-1">Tilt Score</div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-4xl font-bold kpi-num" style={{ color }}>{tilt.score}</span>
              <span className="text-xs text-white/50">/100</span>
            </div>
            <div className="h-2 rounded-full bg-white/5 overflow-hidden">
              <motion.div className="h-full rounded-full" style={{ background: color }}
                initial={{ width: 0 }} animate={{ width: `${tilt.score}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {locked ? (
            <Button variant="outline" onClick={releaseLockdown} className="border-emerald-500/40 text-emerald-400">
              <Lock className="w-4 h-4 mr-2" /> Lockdown Active — Release
            </Button>
          ) : (
            <Button onClick={enableLockdown} disabled={tilt.level === "safe"}
              className="bg-gradient-to-r from-red-500 to-rose-600 text-white disabled:opacity-40">
              <Lock className="w-4 h-4 mr-2" /> Enable Risk Lockdown Mode
            </Button>
          )}
          <span className="text-xs text-white/40 self-center">
            Lockdown blocks new trade entries for 24h. Use it when you're not thinking clearly.
          </span>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tilt.signals.length === 0 ? (
          <GlassCard className="p-6 md:col-span-2 text-center">
            <Activity className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm text-white/70">No tilt signals detected. Your recent trading looks composed.</p>
          </GlassCard>
        ) : tilt.signals.map((s, i) => (
          <motion.div key={s.type} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <GlassCard className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-white/95">{s.label}</span>
              </div>
              <p className="text-sm text-white/70">{s.evidence}</p>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────── AI COACH
const CoachTab = () => {
  const { trades } = useTrades();
  const context = useMemo(() => buildCoachContext(trades), [trades]);
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "I'm Pipfolio AI, your trading coach. I've analyzed your trades. Ask me anything, or tap a suggestion below to get started." },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || streaming) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: text }, { role: "assistant", content: "" }];
    setMessages(next);
    setStreaming(true);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-coach-chat`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ messages: next.slice(0, -1), context }),
      });
      if (!res.ok || !res.body) throw new Error(`Coach error ${res.status}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "", assistant = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n"); buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const p = line.slice(5).trim();
          if (p === "[DONE]") continue;
          try {
            const j = JSON.parse(p);
            const d = j.choices?.[0]?.delta?.content;
            if (d) {
              assistant += d;
              setMessages(m => { const c = [...m]; c[c.length - 1] = { role: "assistant", content: assistant }; return c; });
            }
          } catch { /* ignore */ }
        }
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setStreaming(false);
    }
  };

  const suggestions = [
    { icon: Target, text: "Why am I losing money?" },
    { icon: AlertTriangle, text: "What are my top 3 mistakes?" },
    { icon: Sparkles, text: "Build me an action plan for today" },
    { icon: Calendar, text: "What should I focus on this week?" },
  ];

  return (
    <GlassCard className="p-0 overflow-hidden flex flex-col h-[640px]">
      <div className="px-5 py-3 border-b border-white/5 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: "linear-gradient(135deg,rgba(139,92,246,0.4),rgba(109,40,255,0.15))" }}>
          <Brain className="w-4 h-4 text-[#C4B5FD]" />
        </div>
        <div>
          <div className="text-sm font-bold text-white/95">Pipfolio AI Coach</div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Online · analyzing your trades
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
              m.role === "user"
                ? "text-white"
                : "bg-white/[0.03] border border-white/5 text-white/90"
            }`}
            style={m.role === "user" ? { background: "linear-gradient(135deg,#8B5CF6,#6D28FF)" } : undefined}>
              {m.content || <span className="opacity-50 italic">Thinking…</span>}
            </div>
          </div>
        ))}
      </div>

      {messages.length <= 1 && (
        <div className="px-5 pb-3">
          <div className="grid grid-cols-2 gap-2">
            {suggestions.map(s => (
              <button key={s.text} onClick={() => send(s.text)}
                className="text-left px-3 py-2 rounded-lg bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] hover:border-[#8B5CF6]/30 transition-all text-xs text-white/80 flex items-center gap-2">
                <s.icon className="w-3.5 h-3.5 text-[#A78BFA]" />
                {s.text}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-3 border-t border-white/5 flex gap-2">
        <Textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }}}
          placeholder="Ask your coach anything…"
          className="resize-none min-h-[44px] max-h-32 bg-white/[0.02] border-white/10"
        />
        <Button onClick={() => send()} disabled={streaming || !input.trim()}
          className="bg-gradient-to-r from-[#8B5CF6] to-[#6D28FF] text-white h-11 self-end">
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </GlassCard>
  );
};

// ─────────────────────────────────────────────── PAGE
const AIIntelligenceContent = () => {
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";
  const [tab, setTab] = useState<TabKey>("overview");

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center relative"
              style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.25), rgba(109,40,255,0.10))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 0 30px rgba(139,92,246,0.25)" }}>
              <Sparkles className="w-6 h-6 text-[#C4B5FD]" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 8px #10B981" }} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white/95">Pipfolio AI</h1>
              <p className="text-sm text-white/55">Deep behavioral analysis &amp; trading intelligence</p>
            </div>
          </motion.div>

          <div className="flex flex-wrap gap-2 pf-glass-card p-1.5">
            {TABS.map(t => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                    active ? "text-white" : "text-white/55 hover:text-white/80"
                  }`}
                  style={active ? {
                    background: "linear-gradient(135deg, rgba(139,92,246,0.35), rgba(109,40,255,0.15))",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 0 20px rgba(139,92,246,0.25)"
                  } : undefined}
                >
                  <Icon className="w-4 h-4" />
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {tab === "overview" && <OverviewTab onGoto={setTab} />}
              {tab === "behavior" && <BehavioralTab />}
              {tab === "weekly" && <WeeklyTab />}
              {tab === "patterns" && <PatternsTab />}
              {tab === "dna" && <TradeDNATab />}
              {tab === "tilt" && <TiltTab />}
              {tab === "coach" && <CoachTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

const AIIntelligence = () => (
  <SidebarStateProvider>
    <AIIntelligenceContent />
  </SidebarStateProvider>
);

export default AIIntelligence;
