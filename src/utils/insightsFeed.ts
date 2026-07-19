// AI Insights Feed — computes rotating discoveries from a user's trade history.
// Pure functions, no external calls. Powers the Command Center's insights ticker.

import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

export type InsightSeverity = "positive" | "negative" | "neutral" | "warning";

export interface Insight {
  id: string;
  severity: InsightSeverity;
  headline: string;
  detail?: string;
  metric?: string;
}

function closed(trades: Trade[]) {
  return trades.filter((t) => t.exit_price !== null && t.exit_price !== undefined);
}

function pnl(t: Trade): number {
  return calculateTradeMetrics(t).pnlNet;
}

function pct(n: number, d: number): number {
  return d === 0 ? 0 : (n / d) * 100;
}

/**
 * Compute up to N insights from the user's closed trades.
 * Insights are ranked by "surprise" (deviation from average).
 */
export function computeInsights(trades: Trade[], limit = 12): Insight[] {
  const t = closed(trades);
  if (t.length < 3) {
    return [
      {
        id: "cold-start",
        severity: "neutral",
        headline: "Log at least 5 trades to unlock personalized AI insights.",
        detail: `${t.length} trades logged so far.`,
      },
    ];
  }

  const insights: Insight[] = [];
  const totalPnL = t.reduce((s, x) => s + pnl(x), 0);
  const wins = t.filter((x) => pnl(x) > 0);
  const losses = t.filter((x) => pnl(x) < 0);
  const overallWR = pct(wins.length, t.length);

  // --- Session/time-of-day insight ---
  const hourStats = new Map<number, { n: number; w: number; pnl: number }>();
  for (const x of t) {
    const h = new Date(x.entry_date).getHours();
    const s = hourStats.get(h) ?? { n: 0, w: 0, pnl: 0 };
    s.n++;
    if (pnl(x) > 0) s.w++;
    s.pnl += pnl(x);
    hourStats.set(h, s);
  }
  const timeBuckets = [
    { label: "morning (6am–12pm)", from: 6, to: 12 },
    { label: "afternoon (12pm–5pm)", from: 12, to: 17 },
    { label: "evening (5pm–10pm)", from: 17, to: 22 },
    { label: "late night (10pm–6am)", from: 22, to: 30 }, // wraps
  ];
  const bucketStats = timeBuckets.map((b) => {
    let n = 0, w = 0, p = 0;
    for (const [h, s] of hourStats) {
      const inb = b.to > 24 ? h >= b.from || h < b.to - 24 : h >= b.from && h < b.to;
      if (inb) { n += s.n; w += s.w; p += s.pnl; }
    }
    return { label: b.label, n, w, wr: pct(w, n), pnl: p };
  }).filter((b) => b.n >= 3);
  if (bucketStats.length >= 2) {
    const best = [...bucketStats].sort((a, b) => b.wr - a.wr)[0];
    const worst = [...bucketStats].sort((a, b) => a.wr - b.wr)[0];
    if (best.wr - worst.wr >= 15) {
      insights.push({
        id: "time-best",
        severity: "positive",
        headline: `Your win rate is ${best.wr.toFixed(0)}% in the ${best.label}, ${(best.wr - overallWR).toFixed(0)}pp above average.`,
        metric: `+$${best.pnl.toFixed(0)}`,
      });
      if (worst.pnl < 0 || worst.wr < 40) {
        insights.push({
          id: "time-worst",
          severity: "warning",
          headline: `Your win rate drops to ${worst.wr.toFixed(0)}% in the ${worst.label}.`,
          detail: "Consider reducing size or avoiding this window.",
          metric: worst.pnl < 0 ? `${worst.pnl.toFixed(0)}` : undefined,
        });
      }
    }
  }

  // --- Symbol / instrument insight ---
  const symbolStats = new Map<string, { n: number; w: number; pnl: number }>();
  for (const x of t) {
    const s = symbolStats.get(x.instrument) ?? { n: 0, w: 0, pnl: 0 };
    s.n++;
    if (pnl(x) > 0) s.w++;
    s.pnl += pnl(x);
    symbolStats.set(x.instrument, s);
  }
  const bySymbol = [...symbolStats.entries()]
    .filter(([, s]) => s.n >= 3)
    .map(([sym, s]) => ({ sym, ...s, wr: pct(s.w, s.n), share: pct(s.pnl, totalPnL) }));
  const bestSym = [...bySymbol].sort((a, b) => b.pnl - a.pnl)[0];
  const worstSym = [...bySymbol].sort((a, b) => a.pnl - b.pnl)[0];
  if (bestSym && bestSym.pnl > 0) {
    insights.push({
      id: "sym-best",
      severity: "positive",
      headline: `${bestSym.sym} setups have generated ${Math.abs(bestSym.share).toFixed(0)}% of your total profits.`,
      detail: `${bestSym.n} trades · ${bestSym.wr.toFixed(0)}% win rate`,
      metric: `+$${bestSym.pnl.toFixed(0)}`,
    });
  }
  if (worstSym && worstSym.pnl < 0 && worstSym.sym !== bestSym?.sym) {
    insights.push({
      id: "sym-worst",
      severity: "negative",
      headline: `${worstSym.sym} is your worst performer — ${worstSym.wr.toFixed(0)}% WR across ${worstSym.n} trades.`,
      metric: `${worstSym.pnl.toFixed(0)}`,
    });
  }

  // --- Day-of-week insight ---
  const dayStats = new Map<number, { n: number; w: number; pnl: number }>();
  for (const x of t) {
    const d = new Date(x.entry_date).getDay();
    const s = dayStats.get(d) ?? { n: 0, w: 0, pnl: 0 };
    s.n++;
    if (pnl(x) > 0) s.w++;
    s.pnl += pnl(x);
    dayStats.set(d, s);
  }
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const byDay = [...dayStats.entries()].filter(([, s]) => s.n >= 2).map(([d, s]) => ({ d, ...s, wr: pct(s.w, s.n) }));
  const bestDay = [...byDay].sort((a, b) => b.pnl - a.pnl)[0];
  if (bestDay && bestDay.pnl > 0) {
    insights.push({
      id: "day-best",
      severity: "positive",
      headline: `${dayNames[bestDay.d]} is your most profitable day.`,
      detail: `${bestDay.n} trades · ${bestDay.wr.toFixed(0)}% WR`,
      metric: `+$${bestDay.pnl.toFixed(0)}`,
    });
  }

  // --- Loss trend ---
  if (losses.length >= 6) {
    const recent = losses.slice(-Math.min(5, losses.length));
    const older = losses.slice(0, losses.length - recent.length);
    if (older.length >= 3) {
      const avgRecent = Math.abs(recent.reduce((s, x) => s + pnl(x), 0) / recent.length);
      const avgOlder = Math.abs(older.reduce((s, x) => s + pnl(x), 0) / older.length);
      if (avgRecent > avgOlder * 1.3) {
        insights.push({
          id: "loss-growing",
          severity: "warning",
          headline: "Your average loss is increasing.",
          detail: `Recent avg ${avgRecent.toFixed(0)} vs prior ${avgOlder.toFixed(0)}. Consider tightening stops.`,
        });
      }
    }
  }

  // --- Streak insight ---
  let streak = 0;
  let streakType: "win" | "loss" | null = null;
  for (let i = t.length - 1; i >= 0; i--) {
    const w = pnl(t[i]) > 0;
    if (streakType === null) { streakType = w ? "win" : "loss"; streak = 1; }
    else if ((streakType === "win") === w) streak++;
    else break;
  }
  if (streak >= 3) {
    insights.push({
      id: "streak",
      severity: streakType === "win" ? "positive" : "warning",
      headline: streakType === "win"
        ? `${streak}-trade winning streak — protect the edge.`
        : `${streak} losses in a row — consider stepping back.`,
    });
  }

  // --- Overall win rate context ---
  insights.push({
    id: "wr-summary",
    severity: overallWR >= 55 ? "positive" : overallWR >= 45 ? "neutral" : "negative",
    headline: `Overall win rate: ${overallWR.toFixed(1)}% across ${t.length} closed trades.`,
    metric: totalPnL >= 0 ? `+$${totalPnL.toFixed(0)}` : `$${totalPnL.toFixed(0)}`,
  });

  return insights.slice(0, limit);
}
