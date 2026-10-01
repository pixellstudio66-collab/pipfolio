import { useEffect, useMemo, useState } from "react";
import { useTrades, type Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { supabase } from "@/integrations/supabase/client";
import type { CalDay } from "@/data/pipfolioMock";

const G = "#00D964", R = "#F0424D", O = "#F97316";
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const classify = (s: string) => {
  const u = s.toUpperCase();
  if (/BTC|ETH|SOL|XRP|DOGE|CRYPTO/.test(u)) return "Crypto";
  if (/XAU|XAG|WTI|OIL|BRENT|GOLD|SILVER|NG/.test(u)) return "Commodities";
  if (/US30|NAS|SPX|DAX|GER|US500|NDX|UK100|JP225/.test(u)) return "Indices";
  if (/^[A-Z]{6}$/.test(u.replace(/[^A-Z]/g, ""))) return "Forex";
  return "Other";
};

const bucketLabel = (n: number) =>
  `${n < 0 ? "-" : ""}$${Math.abs(n) >= 1000 ? (Math.abs(n) / 1000).toFixed(1) + "k" : Math.round(Math.abs(n))}`;

/** Real analytics for the Pipfolio screens, derived from the user's synced + journaled trades. */
export function usePfAnalytics() {
  const { trades, isLoading: loading } = useTrades();
  const [brokerBalance, setBrokerBalance] = useState<number | null>(null);

  useEffect(() => {
    supabase
      .from("broker_accounts" as any)
      .select("*")
      .then(({ data }) => {
        const rows = (data as any[]) || [];
        if (!rows.length) return;
        setBrokerBalance(rows.reduce((s, a) => s + Number(a.balance ?? a.equity ?? 0), 0));
      });
  }, []);

  return useMemo(() => {
    const closed = trades
      .filter((t) => t.exit_price !== null)
      .map((t) => ({ t, pnl: calculateTradeMetrics(t).pnlNet, d: new Date(t.exit_date || t.entry_date) }))
      .sort((a, b) => a.d.getTime() - b.d.getTime());

    const netPnl = closed.reduce((s, x) => s + x.pnl, 0);
    const wins = closed.filter((x) => x.pnl > 0);
    const losses = closed.filter((x) => x.pnl < 0);
    const be = closed.length - wins.length - losses.length;

    // daily map
    const dayMap = new Map<string, { pnl: number; trades: number; wins: number; date: Date }>();
    closed.forEach((x) => {
      const k = x.d.toDateString();
      const e = dayMap.get(k) || { pnl: 0, trades: 0, wins: 0, date: new Date(x.d.getFullYear(), x.d.getMonth(), x.d.getDate()) };
      e.pnl += x.pnl; e.trades++; if (x.pnl > 0) e.wins++;
      dayMap.set(k, e);
    });
    const days = [...dayMap.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
    const dailyPnl = days.slice(-60).map((d) => ({ day: d.date.getDate(), pnl: Math.round(d.pnl * 100) / 100 }));

    const buildCalendar = (year: number, month: number): CalDay[] =>
      days
        .filter((d) => d.date.getFullYear() === year && d.date.getMonth() === month)
        .map((d) => ({ date: d.date, pnl: Math.round(d.pnl * 100) / 100, trades: d.trades, winPct: Math.round((d.wins / d.trades) * 100) }));

    let eq = 0, peak = 0;
    const equityCurve: { t: number; equity: number }[] = [];
    const drawdown: { t: number; dd: number }[] = [];
    closed.forEach((x, i) => {
      eq += x.pnl; peak = Math.max(peak, eq);
      equityCurve.push({ t: i + 1, equity: Math.round(eq) });
      drawdown.push({ t: i + 1, dd: -Math.round(peak - eq) });
    });

    // hold time (minutes)
    const hold = (arr: typeof closed) => {
      const v = arr
        .map(({ t }) => {
          const a = new Date(`${t.entry_date.slice(0, 10)}T${t.entry_time || "00:00"}`);
          const b = new Date(`${(t.exit_date || t.entry_date).slice(0, 10)}T${t.exit_time || t.entry_time || "00:00"}`);
          return (b.getTime() - a.getTime()) / 60000;
        })
        .filter((n) => n > 0 && isFinite(n));
      return v.length ? Math.round(v.reduce((s, n) => s + n, 0) / v.length) : 0;
    };
    const holdTime = { winners: hold(wins), losers: hold(losses) };

    // distribution
    let pnlDistribution: { bucket: string; count: number }[] = [];
    if (closed.length) {
      const min = Math.min(...closed.map((x) => x.pnl)), max = Math.max(...closed.map((x) => x.pnl));
      const n = 10, step = (max - min) / n || 1;
      pnlDistribution = Array.from({ length: n }, (_, i) => ({ bucket: bucketLabel(min + step * (i + 0.5)), count: 0 }));
      closed.forEach((x) => { pnlDistribution[Math.min(n - 1, Math.floor((x.pnl - min) / step))].count++; });
    }

    const rolling = closed.map((_, i) => {
      const w = closed.slice(Math.max(0, i - 19), i + 1);
      const gw = w.filter((x) => x.pnl > 0).reduce((s, x) => s + x.pnl, 0);
      const gl = Math.abs(w.filter((x) => x.pnl < 0).reduce((s, x) => s + x.pnl, 0));
      return {
        trade: i + 1,
        winRate: Math.round((w.filter((x) => x.pnl > 0).length / w.length) * 100),
        profitFactor: Math.round((gl ? gw / gl : gw ? 5 : 0) * 100) / 100,
      };
    });

    const group = <K extends string>(key: (t: Trade) => K) => {
      const m = new Map<K, { pnl: number; trades: number; wins: number }>();
      closed.forEach((x) => {
        const k = key(x.t);
        const e = m.get(k) || { pnl: 0, trades: 0, wins: 0 };
        e.pnl += x.pnl; e.trades++; if (x.pnl > 0) e.wins++;
        m.set(k, e);
      });
      return [...m.entries()];
    };
    const assetClasses = group((t) => classify(t.instrument)).map(([name, e]) => ({
      name, pnl: Math.round(e.pnl), trades: e.trades, win: Math.round((e.wins / e.trades) * 100),
    }));
    const symbolPnl = group((t) => t.instrument)
      .map(([symbol, e]) => ({ symbol, pnl: Math.round(e.pnl * 100) / 100, trades: e.trades, win: Math.round((e.wins / e.trades) * 100) }))
      .sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl))
      .slice(0, 8);

    const hours = Array.from({ length: 12 }, (_, i) => ({ hour: `${String(i * 2).padStart(2, "0")}:00`, pnl: 0 }));
    closed.forEach(({ t, pnl }) => {
      const h = parseInt((t.entry_time || "00").slice(0, 2), 10) || 0;
      hours[Math.floor(h / 2) % 12].pnl += pnl;
    });
    const timeOfDay = hours.map((h) => ({ ...h, pnl: Math.round(h.pnl) }));

    const dowMap = [0, 0, 0, 0, 0, 0, 0];
    closed.forEach((x) => { dowMap[x.d.getDay()] += x.pnl; });
    const pnlByDay = [1, 2, 3, 4, 5].map((i) => ({ day: DOW[i], pnl: Math.round(dowMap[i]) }));

    // streaks
    const history: string[] = [];
    let longestWin = 0, longestLoss = 0;
    closed.forEach((x) => {
      const c = x.pnl > 0 ? "W" : x.pnl < 0 ? "L" : null;
      if (!c) return;
      const last = history[history.length - 1];
      if (last && last[0] === c) history[history.length - 1] = c + (parseInt(last.slice(1)) + 1);
      else history.push(c + "1");
    });
    history.forEach((h) => {
      const n = parseInt(h.slice(1));
      if (h[0] === "W") longestWin = Math.max(longestWin, n); else longestLoss = Math.max(longestLoss, n);
    });
    const lastH = history[history.length - 1];
    const streak = {
      current: lastH ? (lastH[0] === "W" ? 1 : -1) * parseInt(lastH.slice(1)) : 0,
      longestWin, longestLoss, history: history.slice(-10),
    };

    const total = closed.length || 1;
    const winLoss = [
      { name: "Wins", value: wins.length, color: G },
      { name: "Losses", value: losses.length, color: R },
    ];
    const profitDistribution = [
      { name: "Wins", value: Math.round((wins.length / total) * 100), color: G },
      { name: "Losses", value: Math.round((losses.length / total) * 100), color: R },
      { name: "Breakeven", value: Math.round((be / total) * 100), color: O },
    ];

    return {
      loading, closedCount: closed.length, brokerBalance, netPnl, dailyPnl, buildCalendar, winLoss, equityCurve,
      holdTime, pnlDistribution, rolling, assetClasses, timeOfDay, drawdown, streak, profitDistribution,
      symbolPnl, pnlByDay,
    };
  }, [trades, loading, brokerBalance]);
}
