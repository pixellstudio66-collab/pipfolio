import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  CalendarDays, Wallet, Flame, TrendingUp, TrendingDown,
  Trophy, ChevronLeft, ChevronRight, Activity,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface Props {
  trades: Trade[];
  startingBalance: number;
}

const money = (v: number) =>
  `${v < 0 ? "-" : "+"}$${Math.abs(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const plain = (v: number) =>
  `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const tone = (v: number) =>
  v > 0 ? "text-emerald-400" : v < 0 ? "text-rose-400" : "text-foreground/70";

const closed = (t: Trade) => t.exit_price !== null && t.exit_price !== undefined;
const pnlOf = (t: Trade) => calculateTradeMetrics(t).pnlNet;
const dayOf = (t: Trade) => (t.exit_date || t.entry_date).slice(0, 10);

const Card = ({
  children, className = "", delay = 0,
}: { children: React.ReactNode; className?: string; delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35, delay }}
    className={`rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl p-4 sm:p-5 ${className}`}
  >
    {children}
  </motion.div>
);

const Label = ({ icon: Icon, text }: { icon: React.ElementType; text: string }) => (
  <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
    <Icon className="w-3.5 h-3.5" /> {text}
  </div>
);

const Row = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div className="flex items-center justify-between text-xs">
    <span className="text-muted-foreground">{k}</span>
    <span className={`font-medium tabular-nums ${cls}`}>{v}</span>
  </div>
);

export const DashboardTopRow = ({ trades, startingBalance }: Props) => {
  const navigate = useNavigate();
  const [monthOffset, setMonthOffset] = useState(0);

  const { data: account } = useQuery({
    queryKey: ["primary_broker_account"],
    queryFn: async () => {
      const { data } = await supabase
        .from("broker_accounts")
        .select("account_name,broker_name,balance,equity,margin,free_margin,connection_status,is_active")
        .order("is_active", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const closedTrades = useMemo(() => trades.filter(closed), [trades]);

  /* ---------- Today ---------- */
  const today = useMemo(() => {
    const key = new Date().toISOString().slice(0, 10);
    const list = closedTrades.filter(t => dayOf(t) === key);
    const pnl = list.reduce((s, t) => s + pnlOf(t), 0);
    const wins = list.filter(t => pnlOf(t) > 0).length;
    return {
      pnl,
      count: list.length,
      winRate: list.length ? (wins / list.length) * 100 : 0,
    };
  }, [closedTrades]);

  /* ---------- Balance ---------- */
  const netPnL = useMemo(() => closedTrades.reduce((s, t) => s + pnlOf(t), 0), [closedTrades]);
  const base = account?.balance ?? (startingBalance ? startingBalance + netPnL : null);
  const equity = account?.equity ?? base;
  const floating = equity !== null && base !== null ? Number(equity) - Number(base) : null;

  /* ---------- Streak ---------- */
  const streak = useMemo(() => {
    const ordered = [...closedTrades].sort((a, b) => dayOf(a).localeCompare(dayOf(b)));
    let cur = 0, type: "win" | "loss" | null = null, bestWin = 0, bestLoss = 0, run = 0, runType: "win" | "loss" | null = null;
    let wins = 0, losses = 0;
    for (const t of ordered) {
      const p = pnlOf(t);
      if (p === 0) continue;
      const k = p > 0 ? "win" : "loss";
      if (k === "win") wins++; else losses++;
      if (k === runType) run++; else { runType = k; run = 1; }
      if (k === "win") bestWin = Math.max(bestWin, run); else bestLoss = Math.max(bestLoss, run);
      cur = run; type = k;
    }
    return { cur, type, bestWin, bestLoss, wins, losses };
  }, [closedTrades]);

  /* ---------- Monthly ---------- */
  const month = useMemo(() => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + monthOffset);
    const y = d.getFullYear(), m = d.getMonth();
    const list = closedTrades.filter(t => {
      const dt = new Date(dayOf(t));
      return dt.getFullYear() === y && dt.getMonth() === m;
    });
    const pnls = list.map(pnlOf);
    const wins = pnls.filter(p => p > 0);
    const losses = pnls.filter(p => p < 0);
    const total = pnls.reduce((s, p) => s + p, 0);
    return {
      label: d.toLocaleString(undefined, { month: "long", year: monthOffset ? "numeric" : undefined }),
      total,
      count: list.length,
      winRate: list.length ? (wins.length / list.length) * 100 : 0,
      avgWin: wins.length ? wins.reduce((s, p) => s + p, 0) / wins.length : 0,
      avgLoss: losses.length ? losses.reduce((s, p) => s + p, 0) / losses.length : 0,
      returnPct: startingBalance ? (total / startingBalance) * 100 : null,
    };
  }, [closedTrades, monthOffset, startingBalance]);

  /* ---------- Extremes ---------- */
  const extremes = useMemo(() => {
    let best: { t: Trade; p: number } | null = null;
    let worst: { t: Trade; p: number } | null = null;
    const days = new Map<string, number>();
    for (const t of closedTrades) {
      const p = pnlOf(t);
      if (!best || p > best.p) best = { t, p };
      if (!worst || p < worst.p) worst = { t, p };
      days.set(dayOf(t), (days.get(dayOf(t)) ?? 0) + p);
    }
    const dayList = [...days.entries()].sort((a, b) => b[1] - a[1]);
    return { best, worst, bestDay: dayList[0] ?? null, worstDay: dayList[dayList.length - 1] ?? null };
  }, [closedTrades]);

  const hasData = closedTrades.length > 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* Today */}
      <Card delay={0}>
        <Label icon={CalendarDays} text="Today" />
        <p className={`mt-3 text-3xl font-bold tabular-nums ${tone(today.pnl)}`}>{money(today.pnl)}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
        </p>
        <div className="mt-4 space-y-1.5">
          <Row k="Trades" v={`${today.count}`} />
          <Row k="Win rate" v={today.count ? `${today.winRate.toFixed(0)}%` : "—"} />
        </div>
      </Card>

      {/* Account balance */}
      <Card delay={0.05}>
        <Label icon={Wallet} text="Account balance" />
        <p className="mt-3 text-3xl font-bold tabular-nums">
          {base !== null ? plain(Number(base)) : "—"}
        </p>
        <p className="text-xs text-muted-foreground mt-1 truncate">
          {account
            ? `${account.account_name}${account.broker_name ? ` · ${account.broker_name}` : ""} · ${account.connection_status === "connected" ? "Connected" : "Not connected"}`
            : startingBalance
              ? "From your risk settings"
              : "Set a starting balance in Risk settings"}
        </p>
        <div className="mt-4 space-y-1.5">
          <Row k="Starting" v={startingBalance ? plain(startingBalance) : "—"} />
          <Row k="Net P&L" v={hasData ? money(netPnL) : "—"} cls={tone(netPnL)} />
          {account && (
            <>
              <Row k="Equity" v={equity != null ? plain(Number(equity)) : "—"} />
              <Row k="Free margin" v={account.free_margin != null ? plain(Number(account.free_margin)) : "—"} />
              <Row
                k="Floating P&L"
                v={floating != null ? money(floating) : "—"}
                cls={floating != null ? tone(floating) : ""}
              />
            </>
          )}
        </div>
      </Card>

      {/* Streak */}
      <Card delay={0.1}>
        <Label icon={Flame} text="Streak" />
        <p className={`mt-3 text-3xl font-bold tabular-nums ${streak.type === "win" ? "text-emerald-400" : streak.type === "loss" ? "text-rose-400" : ""}`}>
          {hasData ? `${streak.cur} ${streak.type === "win" ? (streak.cur === 1 ? "win" : "wins") : streak.cur === 1 ? "loss" : "losses"}` : "—"}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {!hasData ? "No closed trades yet"
            : streak.type === "win" ? "You're on a run — protect it." : "Reset, review, re-enter with a plan."}
        </p>
        <div className="mt-4 space-y-1.5">
          <Row k="Wins / Losses" v={`${streak.wins} / ${streak.losses}`} />
          <Row k="Best win streak" v={`${streak.bestWin}`} cls="text-emerald-400" />
          <Row k="Worst loss streak" v={`${streak.bestLoss}`} cls="text-rose-400" />
        </div>
      </Card>

      {/* Monthly performance */}
      <Card delay={0.15}>
        <div className="flex items-center justify-between">
          <Label icon={Activity} text={month.label} />
          <div className="flex items-center gap-1">
            <button
              aria-label="Previous month"
              onClick={() => setMonthOffset(o => o - 1)}
              className="p-1 rounded-md hover:bg-muted/60 text-muted-foreground"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              aria-label="Next month"
              disabled={monthOffset >= 0}
              onClick={() => setMonthOffset(o => Math.min(0, o + 1))}
              className="p-1 rounded-md hover:bg-muted/60 text-muted-foreground disabled:opacity-30"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p className={`mt-3 text-3xl font-bold tabular-nums ${tone(month.total)}`}>{money(month.total)}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {month.count} trade{month.count === 1 ? "" : "s"} this month
          {month.returnPct !== null && month.count > 0 ? ` · ${month.returnPct.toFixed(2)}%` : ""}
        </p>
        <div className="mt-4 space-y-1.5">
          <Row k="Win rate" v={month.count ? `${month.winRate.toFixed(0)}%` : "—"} />
          <Row k="Avg win" v={month.count ? money(month.avgWin) : "—"} cls="text-emerald-400" />
          <Row k="Avg loss" v={month.count ? money(month.avgLoss) : "—"} cls="text-rose-400" />
        </div>
      </Card>

      {/* Extremes */}
      <Card delay={0.2} className="sm:col-span-2 xl:col-span-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            disabled={!extremes.best}
            onClick={() => extremes.best && navigate(`/journal/${extremes.best.t.id}`)}
            className="text-left rounded-xl p-3 -m-1 transition-colors hover:bg-muted/40 disabled:hover:bg-transparent"
          >
            <Label icon={Trophy} text="Biggest win" />
            <p className={`mt-2 text-2xl font-bold tabular-nums ${tone(extremes.best?.p ?? 0)}`}>
              {extremes.best ? money(extremes.best.p) : "—"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {extremes.best ? `${extremes.best.t.instrument} · ${dayOf(extremes.best.t)}` : "No closed trades yet"}
            </p>
          </button>

          <button
            disabled={!extremes.worst}
            onClick={() => extremes.worst && navigate(`/journal/${extremes.worst.t.id}`)}
            className="text-left rounded-xl p-3 -m-1 transition-colors hover:bg-muted/40 disabled:hover:bg-transparent"
          >
            <Label icon={TrendingDown} text="Biggest loss" />
            <p className={`mt-2 text-2xl font-bold tabular-nums ${tone(extremes.worst?.p ?? 0)}`}>
              {extremes.worst ? money(extremes.worst.p) : "—"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {extremes.worst ? `${extremes.worst.t.instrument} · ${dayOf(extremes.worst.t)}` : "No closed trades yet"}
            </p>
          </button>

          <div className="rounded-xl p-3 -m-1">
            <Label icon={TrendingUp} text="Best day" />
            <p className={`mt-2 text-2xl font-bold tabular-nums ${tone(extremes.bestDay?.[1] ?? 0)}`}>
              {extremes.bestDay ? money(extremes.bestDay[1]) : "—"}
            </p>
            <p className="text-xs text-muted-foreground">{extremes.bestDay?.[0] ?? "—"}</p>
          </div>

          <div className="rounded-xl p-3 -m-1">
            <Label icon={TrendingDown} text="Worst day" />
            <p className={`mt-2 text-2xl font-bold tabular-nums ${tone(extremes.worstDay?.[1] ?? 0)}`}>
              {extremes.worstDay ? money(extremes.worstDay[1]) : "—"}
            </p>
            <p className="text-xs text-muted-foreground">{extremes.worstDay?.[0] ?? "—"}</p>
          </div>
        </div>
      </Card>
    </div>
  );
};
