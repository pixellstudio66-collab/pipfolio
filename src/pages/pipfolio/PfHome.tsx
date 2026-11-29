import { useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import {
  BookOpen, TrendingUp, Gauge, Target, ChevronDown, Flame, CalendarCheck, Sparkles,
} from "lucide-react";
import { format } from "date-fns";
import { PfLayout } from "@/components/pipfolio/PfLayout";
import { PF_COLORS, PfCard, PfLabel, PfPills, PfStatCard, PfTooltip } from "@/components/pipfolio/PfKit";
import { useTrades, Trade } from "@/hooks/useTrades";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { calculateAdvancedMetrics } from "@/utils/advancedMetrics";

const RANGES = ["30 Days", "90 Days", "All Time"] as const;
const VIEWS = ["Line Chart", "Bar Chart"] as const;

const money = (n: number, dp = 2) =>
  `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;

const PURPLE = "#8B5CF6";

export function PfHomeBody() {
  const { trades, isLoading } = useTrades();
  const { settings } = useRiskSettings();
  const [view, setView] = useState<(typeof VIEWS)[number]>("Line Chart");
  const [range, setRange] = useState<(typeof RANGES)[number]>("30 Days");

  const startingBalance = settings?.account_balance || 0;

  const closed = useMemo(
    () =>
      trades
        .filter((t) => t.exit_price !== null)
        .slice()
        .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime()),
    [trades]
  );

  const metrics = useMemo(() => calculateAdvancedMetrics(trades), [trades]);

  const windowed = useMemo(() => {
    if (range === "All Time") return closed;
    const days = range === "30 Days" ? 30 : 90;
    const cutoff = Date.now() - days * 86400000;
    return closed.filter((t) => new Date(t.entry_date).getTime() >= cutoff);
  }, [closed, range]);

  const equity = useMemo(() => {
    let running = startingBalance;
    return windowed.map((t) => {
      running += calculateTradeMetrics(t).pnlNet;
      return { day: format(new Date(t.entry_date), "MMM d"), balance: Number(running.toFixed(2)) };
    });
  }, [windowed, startingBalance]);

  const bySymbol = useMemo(() => {
    const map = new Map<string, number>();
    closed.forEach((t) => {
      map.set(t.instrument, (map.get(t.instrument) || 0) + calculateTradeMetrics(t).pnlNet);
    });
    return [...map.entries()]
      .map(([symbol, value]) => ({ symbol, value: Number(value.toFixed(2)) }))
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
      .slice(0, 7);
  }, [closed]);

  const todayPnl = useMemo(() => {
    const today = new Date().toDateString();
    return closed
      .filter((t) => new Date(t.entry_date).toDateString() === today)
      .reduce((s, t) => s + calculateTradeMetrics(t).pnlNet, 0);
  }, [closed]);

  const daysJournaled = useMemo(
    () => new Set(trades.map((t) => new Date(t.entry_date).toDateString())).size,
    [trades]
  );

  const withNotes = trades.filter((t) => (t.notes && t.notes.trim()) || (t.reason && t.reason.trim())).length;
  const journalQuality = trades.length ? Math.round((withNotes / trades.length) * 100) : 0;

  const recent = useMemo(
    () =>
      trades
        .slice()
        .sort((a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime())
        .slice(0, 5),
    [trades]
  );

  const netPnl = metrics.netProfit;

  if (isLoading) {
    return (
      <div className="pf-scope grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg border border-border/70 bg-secondary/60" />
        ))}
      </div>
    );
  }

  if (trades.length === 0) {
    return (
      <div className="pf-scope">
        <PfCard className="text-center">
          <h2 className="text-lg font-semibold text-foreground">No trades journaled yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            This dashboard is built entirely from your own journal. Log your first trade and every number here fills in.
          </p>
          <Link
            to="/journal/new"
            className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Log a trade
          </Link>
        </PfCard>
      </div>
    );
  }

  return (
    <div className="pf-scope text-foreground">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PfStatCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Net P&L"
          value={money(netPnl)}
          valueColor={netPnl >= 0 ? PF_COLORS.green : PF_COLORS.red}
          subtext={`${metrics.winningTrades}W / ${metrics.losingTrades}L closed`}
        />
        <PfStatCard
          icon={<Gauge className="h-4 w-4" />}
          label="Win Rate"
          value={`${metrics.winRate.toFixed(1)}%`}
          subtext={`Avg R:R ${metrics.avgRR ? metrics.avgRR.toFixed(2) : "—"}`}
        />
        <PfStatCard
          icon={<Target className="h-4 w-4" />}
          label="Profit Factor"
          value={Number.isFinite(metrics.profitFactor) ? metrics.profitFactor.toFixed(2) : "∞"}
          subtext={`Expectancy ${money(metrics.expectancy)}`}
        />
        <PfStatCard
          icon={<BookOpen className="h-4 w-4" />}
          label="Journaled Trades"
          value={`${trades.length}`}
          subtext={`${daysJournaled} trading days · today ${money(todayPnl)}`}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <PfCard>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Equity Curve</h2>
              <div className="flex items-center gap-2">
                <PfPills options={VIEWS} value={view} onChange={setView} />
                <button
                  onClick={() => setRange(RANGES[(RANGES.indexOf(range) + 1) % RANGES.length])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
                >
                  {range} <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ["Balance", money(startingBalance + netPnl)],
                ["Gross Profit", money(metrics.grossProfit)],
                ["Gross Loss", money(-Math.abs(metrics.grossLoss))],
                ["Average Win", money(metrics.avgWin)],
                ["Average Loss", money(-Math.abs(metrics.avgLoss))],
                ["Max Drawdown", `${metrics.maxDrawdownPercent.toFixed(1)}%`],
              ].map(([l, v]) => (
                <div key={l}>
                  <PfLabel>{l}</PfLabel>
                  <p className="mt-1 text-sm font-bold tabular-nums">{v}</p>
                </div>
              ))}
            </div>

            <div className="h-[280px]">
              {equity.length === 0 ? (
                <div className="grid h-full place-items-center text-sm text-muted-foreground">
                  No closed trades in this range.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {view === "Line Chart" ? (
                    <AreaChart data={equity}>
                      <defs>
                        <linearGradient id="pfPurple" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={PURPLE} stopOpacity={0.4} />
                          <stop offset="100%" stopColor={PURPLE} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis domain={["auto", "auto"]} tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={64} />
                      <Tooltip content={<PfTooltip />} />
                      <Area type="monotone" dataKey="balance" name="Balance" stroke={PURPLE} strokeWidth={2} fill="url(#pfPurple)" />
                    </AreaChart>
                  ) : (
                    <BarChart data={equity}>
                      <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis domain={["auto", "auto"]} tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={64} />
                      <Tooltip cursor={{ fill: "hsl(var(--muted) / 0.6)" }} content={<PfTooltip />} />
                      <Bar dataKey="balance" name="Balance" fill={PURPLE} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </PfCard>

          <PfCard>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">P&L by Instrument</h2>
              <span className="text-xs text-muted-foreground">From your journaled trades</span>
            </div>
            <div className="h-[260px]">
              {bySymbol.length === 0 ? (
                <div className="grid h-full place-items-center text-sm text-muted-foreground">No closed trades yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bySymbol}>
                    <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                    <XAxis dataKey="symbol" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={56} />
                    <Tooltip cursor={{ fill: "hsl(var(--muted) / 0.6)" }} content={<PfTooltip />} />
                    <Bar dataKey="value" name="Net P&L" radius={[6, 6, 0, 0]}>
                      {bySymbol.map((s, i) => (
                        <Cell key={i} fill={s.value >= 0 ? PF_COLORS.green : PF_COLORS.red} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </PfCard>
        </div>

        <div className="space-y-4">
          <PfCard>
            <h2 className="mb-4 text-lg font-semibold">Journal Health</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border/70 bg-secondary/40 p-3">
                <CalendarCheck className="mb-2 h-4 w-4 text-primary" />
                <p className="text-lg font-bold tabular-nums">{daysJournaled}</p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Days journaled</p>
              </div>
              <div className="rounded-lg border border-border/70 bg-secondary/40 p-3">
                <Flame className="mb-2 h-4 w-4 text-primary" />
                <p className="text-lg font-bold tabular-nums">
                  {metrics.currentStreak.count}
                  <span className="ml-1 text-[11px] font-medium uppercase text-muted-foreground">
                    {metrics.currentStreak.type}
                  </span>
                </p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Current streak</p>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <PfLabel>Notes completeness</PfLabel>
                <span className="text-xs font-semibold tabular-nums">{journalQuality}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full" style={{ width: `${journalQuality}%`, background: PURPLE }} />
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {withNotes} of {trades.length} trades have notes or a reason logged.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <PfLabel>Best trade</PfLabel>
                <p className="mt-1 font-bold tabular-nums" style={{ color: PF_COLORS.green }}>
                  {money(metrics.largestWin)}
                </p>
              </div>
              <div>
                <PfLabel>Worst trade</PfLabel>
                <p className="mt-1 font-bold tabular-nums" style={{ color: PF_COLORS.red }}>
                  {money(-Math.abs(metrics.largestLoss))}
                </p>
              </div>
            </div>

            <Link
              to="/journal/new"
              className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-primary py-2 text-xs font-semibold text-primary-foreground"
            >
              <Sparkles className="h-3.5 w-3.5" /> Log a trade
            </Link>
          </PfCard>

          <PfCard>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent Trades</h2>
              <Link to="/journal" className="text-xs text-muted-foreground hover:text-foreground">
                View all
              </Link>
            </div>
            <div className="space-y-2">
              {recent.map((t: Trade) => {
                const m = calculateTradeMetrics(t);
                const open = t.exit_price === null;
                return (
                  <Link
                    key={t.id}
                    to={`/trade/${t.id}`}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent/60"
                  >
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[10px] font-bold"
                      style={{ background: "hsl(var(--primary) / 0.1)", color: "hsl(var(--primary))" }}
                    >
                      {t.instrument.slice(0, 3).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{t.instrument}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {(t.position_type || "long").toUpperCase()} · {format(new Date(t.entry_date), "MMM d")}
                      </p>
                    </div>
                    <span
                      className="text-sm font-bold tabular-nums"
                      style={{ color: open ? "hsl(var(--muted-foreground))" : m.pnlNet >= 0 ? PF_COLORS.green : PF_COLORS.red }}
                    >
                      {open ? "OPEN" : money(m.pnlNet)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </PfCard>
        </div>
      </div>
    </div>
  );
}

export default function PfHome() {
  return (
    <PfLayout>
      <PfHomeBody />
    </PfLayout>
  );
}
