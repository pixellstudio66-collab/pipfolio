import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, DollarSign, Zap, Percent, Trophy, BarChart3, Clock, Sparkles, Camera, MessageCircle, Shield, LineChart, ListChecks, Loader2, RefreshCw } from "lucide-react";
import { useTrades, type Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { useAIInsights } from "@/hooks/useAIInsights";
import { DailyPlan } from "@/components/dashboard/DailyPlan";
import pipfolioLogo from "@/assets/pipfolio-logo.png";
import { Button } from "@/components/ui/button";

type Tab = "plan" | "vision" | "coach" | "weekly" | "patterns" | "alerts" | "overview";
const TABS: { id: Tab; label: string; icon: any; href?: string }[] = [
  { id: "plan", label: "Today's Plan", icon: ListChecks },
  { id: "vision", label: "Chart Vision", icon: Camera, href: "/ai-panel" },
  { id: "coach", label: "AI Coach", icon: MessageCircle, href: "/ai-coach" },
  { id: "weekly", label: "Weekly Summary", icon: Calendar },
  { id: "patterns", label: "Patterns", icon: BarChart3 },
  { id: "alerts", label: "AI Alerts", icon: Shield, href: "/ai-intelligence" },
  { id: "overview", label: "Overview", icon: LineChart },
];

const money = (n: number) => `${n >= 0 ? "+" : "-"}$${Math.abs(n).toFixed(2)}`;
const iso = (d: Date) => d.toISOString().slice(0, 10);

function startOfWeek(d: Date) { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate() - x.getDay()); return x; }

function stats(trades: Trade[]) {
  const closed = trades.filter((t) => t.exit_price !== null);
  const rows = closed.map((t) => ({ t, p: calculateTradeMetrics(t).pnlNet }));
  const wins = rows.filter((r) => r.p > 0), losses = rows.filter((r) => r.p <= 0);
  const gw = wins.reduce((s, r) => s + r.p, 0), gl = Math.abs(losses.reduce((s, r) => s + r.p, 0));
  const byDay: Record<string, number> = {}, bySym: Record<string, { n: number; p: number }> = {};
  rows.forEach(({ t, p }) => {
    byDay[t.exit_date || t.entry_date] = (byDay[t.exit_date || t.entry_date] || 0) + p;
    bySym[t.instrument] ??= { n: 0, p: 0 }; bySym[t.instrument].n++; bySym[t.instrument].p += p;
  });
  const days = Object.entries(byDay).sort((a, b) => b[1] - a[1]);
  const syms = Object.entries(bySym);
  const dir = (d: string) => { const r = rows.filter((x) => (x.t.position_type || "long") === d); return r.length ? (r.filter((x) => x.p > 0).length / r.length) * 100 : null; };
  const durs = closed.map((t) => (t as any).trade_duration_minutes).filter((x): x is number => typeof x === "number" && x >= 0);
  return {
    n: rows.length, pnl: gw - gl, winRate: rows.length ? (wins.length / rows.length) * 100 : 0,
    pf: gl > 0 ? gw / gl : gw > 0 ? Infinity : 0,
    avgWin: wins.length ? gw / wins.length : 0, avgLoss: losses.length ? gl / losses.length : 0,
    largestWin: wins.length ? Math.max(...wins.map((r) => r.p)) : 0,
    largestLoss: losses.length ? Math.min(...losses.map((r) => r.p)) : 0,
    bestDay: days[0], tradingDays: days.length,
    mostTraded: syms.sort((a, b) => b[1].n - a[1].n)[0],
    mostProfitable: [...syms].sort((a, b) => b[1].p - a[1].p)[0],
    longWR: dir("long"), shortWR: dir("short"),
    avgDur: durs.length ? durs.reduce((a, b) => a + b, 0) / durs.length : null,
  };
}

const delta = (cur: number, prev: number) => (prev === 0 ? null : ((cur - prev) / Math.abs(prev)) * 100);

function Kpi({ label, value, sub, icon: Icon, tone }: any) {
  return (
    <div className="tj-card p-5">
      <div className="flex justify-between text-sm text-muted-foreground"><span>{label}</span><Icon className="w-4 h-4" /></div>
      <div className={`text-3xl font-bold mt-2 tabular-nums ${tone ?? "text-foreground"}`}>{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

function Row({ l, v, tone }: { l: string; v: React.ReactNode; tone?: string }) {
  return <div className="flex flex-wrap justify-between gap-2 py-1.5 text-sm"><span className="text-muted-foreground">{l}</span><span className={`font-medium tabular-nums ${tone ?? "text-foreground"}`}>{v}</span></div>;
}

function Panel({ title, icon: Icon, children }: any) {
  return <div className="tj-card p-5"><h3 className="flex items-center gap-2 text-xl font-semibold mb-3"><Icon className="w-4 h-4 text-primary" />{title}</h3>{children}</div>;
}

export default function AIHub() {
  const { trades, isLoading } = useTrades();
  const [tab, setTab] = useState<Tab>("plan");
  const [offset, setOffset] = useState(0);
  const { insights, generateInsight } = useAIInsights();

  const week = useMemo(() => {
    const s = startOfWeek(new Date()); s.setDate(s.getDate() + offset * 7);
    const e = new Date(s); e.setDate(e.getDate() + 6);
    const ps = new Date(s); ps.setDate(ps.getDate() - 7); const pe = new Date(s); pe.setDate(pe.getDate() - 1);
    const inR = (a: Date, b: Date) => trades.filter((t) => { const d = t.exit_date || t.entry_date; return d >= iso(a) && d <= iso(b); });
    return { s, e, cur: stats(inR(s, e)), prev: stats(inR(ps, pe)) };
  }, [trades, offset]);
  const all = useMemo(() => stats(trades), [trades]);
  const weeklyInsight = insights.find((i) => i.insight_type === "weekly_summary" && i.start_date === iso(week.s));

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const c = week.cur;
  const pnlTone = (n: number) => (n >= 0 ? "text-success" : "text-destructive");

  return (
    <div className="py-6 space-y-6 pipfolio-workspace">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-3">
        <div className="flex items-center gap-4"><img src={pipfolioLogo} alt="Pipfolio" className="w-12 h-12" /><div><h1 className="text-3xl font-semibold">Pipfolio 3.0</h1><p className="text-sm text-muted-foreground">{greet}. Make every decision count.</p></div></div>
        <Button variant="outline" asChild><Link to="/journal/new"><Zap className="w-4 h-4 mr-2" />Log trade</Link></Button>
      </header>

      <div className="flex gap-1 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const cls = `flex items-center gap-2 px-4 py-2 rounded-xl text-sm whitespace-nowrap transition-colors ${tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"}`;
          return t.href
            ? <Link key={t.id} to={t.href} className={cls}><t.icon className="w-4 h-4" />{t.label}</Link>
            : <Button key={t.id} variant="ghost" onClick={() => setTab(t.id)} className={cls} aria-pressed={tab === t.id}><t.icon className="w-4 h-4" />{t.label}</Button>;
        })}
      </div>

      {isLoading ? <div className="grid place-items-center py-20"><Loader2 className="animate-spin text-primary" /></div> : (
      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        {tab === "plan" && (
          <div className="grid xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)] gap-5 items-start">
            <DailyPlan />
            <aside className="space-y-4">
              <div className="liquid-widget p-5"><div className="flex items-center gap-2 text-sm text-muted-foreground"><LineChart className="w-4 h-4" />Journal context</div><div className="text-3xl font-semibold mt-3 tabular-nums">{all.n}</div><p className="text-sm text-muted-foreground mt-1">Closed trades in your journal</p><div className="flex justify-between mt-5 pt-4 border-t border-border"><span className="text-sm text-muted-foreground">Win rate</span><span className="font-semibold">{all.n ? `${all.winRate.toFixed(1)}%` : "—"}</span></div><div className="flex justify-between mt-2"><span className="text-sm text-muted-foreground">Net P&L</span><span className={`font-semibold ${pnlTone(all.pnl)}`}>{money(all.pnl)}</span></div></div>
              <div className="space-y-2">
                {[{ href: "/setup-finder", title: "Setup Finder", detail: "Market preparation", Icon: ListChecks }, { href: "/journal", title: "Trade Journal", detail: "Execution & review", Icon: Zap }, { href: "/behavioral", title: "Behavioral Engine", detail: "Discipline & patterns", Icon: Shield }].map(({ href, title, detail, Icon }) => <Button key={href} variant="ghost" asChild className="liquid-widget w-full h-auto p-4 justify-start"><Link to={href}><Icon className="w-5 h-5 mr-3 shrink-0 text-primary" /><span className="text-left"><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-muted-foreground mt-1">{detail}</span></span><ChevronRight className="w-4 h-4 ml-auto" /></Link></Button>)}
              </div>
            </aside>
          </div>
        )}
        {tab === "weekly" && (<>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl grid place-items-center bg-muted/40"><Calendar className="w-5 h-5 text-primary" /></div>
              <div><div className="text-lg font-semibold">Weekly Summary</div>
                <div className="text-sm text-muted-foreground">{week.s.toLocaleDateString(undefined,{month:"short",day:"numeric"})} – {week.e.toLocaleDateString(undefined,{month:"short",day:"numeric"})} {offset === 0 && <span className="text-primary">(Current Week)</span>}</div></div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" onClick={() => setOffset(offset - 1)}><ChevronLeft className="w-4 h-4" /></Button>
              <Button variant="outline" onClick={() => setOffset(0)}>Today</Button>
              <Button variant="outline" size="icon" disabled={offset >= 0} onClick={() => setOffset(offset + 1)}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          </div>
          {c.n === 0 ? <div className="tj-card p-10 text-center text-muted-foreground">No closed trades this week yet.</div> : (<>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {(() => { const d = delta(c.pnl, week.prev.pnl); return <Kpi label="Total P&L" icon={DollarSign} value={money(c.pnl)} tone={pnlTone(c.pnl)} sub={d !== null ? `${d >= 0 ? "↗ +" : "↘ "}${d.toFixed(1)}% vs last week` : "No trades last week"} />; })()}
            <Kpi label="Trades" icon={Zap} value={c.n} sub={`${c.tradingDays} trading days • ${(c.n / Math.max(1, c.tradingDays)).toFixed(1)} avg/day`} />
            {(() => { const d = delta(c.winRate, week.prev.winRate); return <Kpi label="Win Rate" icon={Percent} value={`${c.winRate.toFixed(1)}%`} tone={c.winRate >= 50 ? "text-success" : "text-destructive"} sub={d !== null ? `${d >= 0 ? "+" : ""}${d.toFixed(1)}% vs last week` : undefined} />; })()}
            <Kpi label="Profit Factor" icon={Trophy} value={c.pf === Infinity ? "∞" : c.pf.toFixed(2)} sub={c.pf >= 2 ? "Excellent" : c.pf >= 1 ? "Profitable" : "Below breakeven"} />
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            <Panel title="Win/Loss Breakdown" icon={BarChart3}>
              <Row l="Avg Win" v={money(c.avgWin)} tone="text-success" />
              <Row l="Avg Loss" v={money(-c.avgLoss)} tone="text-destructive" />
              <Row l="Risk/Reward" v={c.avgLoss ? `${(c.avgWin / c.avgLoss).toFixed(2)}:1` : "—"} />
            </Panel>
            <Panel title="Highlights" icon={Trophy}>
              <Row l="Largest Win" v={money(c.largestWin)} tone="text-success" />
              <Row l="Largest Loss" v={money(c.largestLoss)} tone="text-destructive" />
              {c.bestDay && <Row l={`Best Day · ${new Date(c.bestDay[0]).toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"})}`} v={money(c.bestDay[1])} tone={pnlTone(c.bestDay[1])} />}
            </Panel>
            <Panel title="Patterns" icon={Clock}>
              <Row l="Most Traded" v={c.mostTraded?.[0] ?? "—"} />
              <Row l="Most Profitable" v={c.mostProfitable ? `${c.mostProfitable[0]} (${money(c.mostProfitable[1].p)})` : "—"} tone="text-success" />
              <Row l="Avg Duration" v={c.avgDur !== null ? `${Math.round(c.avgDur)} min` : "—"} />
              <Row l="Long Win Rate" v={c.longWR !== null ? `${c.longWR.toFixed(0)}%` : "—"} />
              <Row l="Short Win Rate" v={c.shortWR !== null ? `${c.shortWR.toFixed(0)}%` : "—"} />
            </Panel>
          </div>
          <div className="tj-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3"><div className="h-11 w-11 rounded-xl grid place-items-center bg-primary/15"><Sparkles className="w-5 h-5 text-primary" /></div>
                <div><div className="text-xl font-semibold">AI Weekly Analysis</div><div className="text-sm text-muted-foreground">Personalized insights for this week</div></div></div>
              <Button onClick={() => generateInsight.mutate({ analysisType: "weekly_summary", timeRange: { start: iso(week.s), end: iso(week.e) } })} disabled={generateInsight.isPending}>
                {generateInsight.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}Generate
              </Button>
            </div>
            {weeklyInsight && <div className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">{weeklyInsight.content}</div>}
          </div>
          </>)}
        </>)}

        {tab === "patterns" && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(trades.filter((t) => t.exit_price !== null).reduce<Record<string, { n: number; w: number; p: number }>>((acc, t) => {
              const k = t.strategy_tag || t.session_tag || t.instrument; const p = calculateTradeMetrics(t).pnlNet;
              acc[k] ??= { n: 0, w: 0, p: 0 }; acc[k].n++; if (p > 0) acc[k].w++; acc[k].p += p; return acc;
            }, {})).sort((a, b) => b[1].p - a[1].p).map(([k, v]) => {
              const wr = (v.w / v.n) * 100; const good = v.p > 0 && wr >= 50;
              return (
                <div key={k} className="tj-card p-5">
                  <div className="flex justify-between items-start"><div className="font-semibold">{k}</div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${good ? "bg-success/15 text-success" : v.p < 0 ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary"}`}>{good ? "EDGE" : v.p < 0 ? "LEAK" : "WATCH"}</span></div>
                  <div className={`text-2xl font-bold mt-2 ${pnlTone(v.p)}`}>{money(v.p)}</div>
                  <div className="text-xs text-muted-foreground mt-1">{v.n} trades · {wr.toFixed(0)}% win rate</div>
                </div>);
            })}
            {trades.length === 0 && <div className="tj-card p-10 text-center text-muted-foreground col-span-full">Log trades to discover patterns.</div>}
          </div>
        )}

        {tab === "overview" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Kpi label="All-time P&L" icon={DollarSign} value={money(all.pnl)} tone={pnlTone(all.pnl)} />
            <Kpi label="Closed Trades" icon={Zap} value={all.n} />
            <Kpi label="Win Rate" icon={Percent} value={`${all.winRate.toFixed(1)}%`} />
            <Kpi label="Profit Factor" icon={Trophy} value={all.pf === Infinity ? "∞" : all.pf.toFixed(2)} />
          </div>
        )}
      </motion.div>)}
    </div>
  );
}
