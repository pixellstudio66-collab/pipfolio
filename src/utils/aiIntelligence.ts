import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "./tradeCalculations";
import { calculateAdvancedMetrics } from "./advancedMetrics";

// Shared memoization keyed by Trade[] reference so recomputes across
// remounted tabs are free while the underlying trades array is stable.
const memo = <T,>(fn: (trades: Trade[]) => T) => {
  const cache = new WeakMap<Trade[], T>();
  return (trades: Trade[]): T => {
    const hit = cache.get(trades);
    if (hit !== undefined) return hit;
    const v = fn(trades);
    cache.set(trades, v);
    return v;
  };
};

// ========================================================================
// BEHAVIORAL SCORES — 7 dimensions + overall Trader Score (0-100)
// ========================================================================

export interface BehavioralScores {
  discipline: number;
  consistency: number;
  risk: number;
  execution: number;
  patience: number;
  focus: number;
  psychology: number;
  overall: number;
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

function _calculateBehavioralScores(trades: Trade[]): BehavioralScores {
  const closed = trades.filter(t => t.exit_price !== null);
  if (closed.length === 0) {
    return { discipline: 0, consistency: 0, risk: 0, execution: 0, patience: 0, focus: 0, psychology: 0, overall: 0 };
  }
  const m = calculateAdvancedMetrics(trades);
  const withMetrics = closed.map(t => ({ trade: t, ...calculateTradeMetrics(t) }));

  // Discipline: % trades with stop_loss set + adherence to plan (grade A/B) + no revenge/fomo
  const withStops = closed.filter(t => t.stop_loss !== null).length / closed.length;
  const goodGrades = closed.filter(t => t.trade_grade && ["A+", "A", "B"].includes(t.trade_grade)).length / closed.length;
  const badEmotions = closed.filter(t => t.emotion_tag && ["revenge", "fomo", "greed"].includes(t.emotion_tag)).length / closed.length;
  const discipline = clamp(withStops * 40 + goodGrades * 40 + (1 - badEmotions) * 20);

  // Consistency: 100 - stddev of daily P&L / avg daily P&L (coefficient of variation)
  const daily: Record<string, number> = {};
  withMetrics.forEach(x => { daily[x.trade.entry_date] = (daily[x.trade.entry_date] || 0) + x.pnlNet; });
  const dv = Object.values(daily);
  const mean = dv.reduce((s, v) => s + v, 0) / (dv.length || 1);
  const sd = Math.sqrt(dv.reduce((s, v) => s + (v - mean) ** 2, 0) / (dv.length || 1));
  const cv = Math.abs(mean) > 0 ? sd / Math.abs(mean) : 5;
  const consistency = clamp(100 - cv * 15);

  // Risk: profit factor scaled + drawdown penalty
  const pfScore = Math.min(m.profitFactor * 25, 60);
  const ddPenalty = Math.min(m.maxDrawdownPercent, 40);
  const risk = clamp(pfScore + 40 - ddPenalty);

  // Execution: win rate + avg RR
  const execution = clamp(m.winRate * 0.5 + Math.min(m.avgRR, 4) * 12.5);

  // Patience: reward hold time > 15 min avg, penalize < 5 min avg
  const avgMin = m.avgTradeDuration;
  const patience = clamp(avgMin < 5 ? 30 : avgMin > 60 ? 90 : 30 + (avgMin / 60) * 60);

  // Focus: penalize overtrading (>10/day), reward <4/day
  const tpd = m.tradesPerDay;
  const focus = clamp(tpd > 10 ? 30 : tpd < 2 ? 70 : 100 - tpd * 6);

  // Psychology: emotion distribution (calm/discipline/confident = good)
  const goodMood = closed.filter(t => t.emotion_tag && ["calm", "discipline", "confident"].includes(t.emotion_tag)).length;
  const tagged = closed.filter(t => t.emotion_tag).length;
  const psychology = tagged > 0 ? clamp((goodMood / tagged) * 100) : 60;

  const overall = clamp(
    discipline * 0.18 + consistency * 0.15 + risk * 0.18 + execution * 0.17 +
    patience * 0.10 + focus * 0.10 + psychology * 0.12
  );

  return {
    discipline: Math.round(discipline),
    consistency: Math.round(consistency),
    risk: Math.round(risk),
    execution: Math.round(execution),
    patience: Math.round(patience),
    focus: Math.round(focus),
    psychology: Math.round(psychology),
    overall: Math.round(overall),
  };
}

// ========================================================================
// PATTERN DETECTION
// ========================================================================

export interface DetectedPattern {
  id: string;
  title: string;
  severity: "low" | "medium" | "high";
  description: string;
  metric: string;
  suggestion: string;
}

function _detectPatterns(trades: Trade[]): DetectedPattern[] {
  const closed = trades.filter(t => t.exit_price !== null);
  const patterns: DetectedPattern[] = [];
  if (closed.length < 5) return patterns;

  const withMetrics = closed
    .map(t => ({ trade: t, ...calculateTradeMetrics(t) }))
    .sort((a, b) => new Date(a.trade.entry_date + "T" + (a.trade.entry_time || "00:00")).getTime()
                  - new Date(b.trade.entry_date + "T" + (b.trade.entry_time || "00:00")).getTime());

  // Revenge trading: after a loss, next trade opened within 30min with larger size
  let revengeCount = 0;
  for (let i = 1; i < withMetrics.length; i++) {
    const prev = withMetrics[i - 1], cur = withMetrics[i];
    if (prev.pnlNet < 0 && cur.trade.entry_date === prev.trade.entry_date) {
      if (cur.trade.position_size > prev.trade.position_size * 1.2) revengeCount++;
      if (cur.trade.emotion_tag === "revenge") revengeCount++;
    }
  }
  if (revengeCount >= 2) patterns.push({
    id: "revenge",
    title: "Revenge Trading",
    severity: revengeCount > 5 ? "high" : "medium",
    description: `${revengeCount} trades detected where you sized up immediately after a loss.`,
    metric: `${revengeCount} instances`,
    suggestion: "Enforce a 30-minute cool-down after any loss. Halve your size on the next trade.",
  });

  // Overtrading: days with > 8 trades
  const perDay: Record<string, number> = {};
  closed.forEach(t => { perDay[t.entry_date] = (perDay[t.entry_date] || 0) + 1; });
  const overDays = Object.entries(perDay).filter(([, c]) => c > 8);
  if (overDays.length > 0) patterns.push({
    id: "overtrading",
    title: "Overtrading",
    severity: overDays.length > 3 ? "high" : "medium",
    description: `${overDays.length} day(s) with more than 8 trades. Quality drops as frequency rises.`,
    metric: `Worst day: ${overDays.sort((a, b) => b[1] - a[1])[0][1]} trades`,
    suggestion: "Cap yourself at 4 A-grade trades per day. Walk away after 2 losses.",
  });

  // FOMO entries
  const fomo = closed.filter(t => t.emotion_tag === "fomo").length;
  if (fomo >= 3) patterns.push({
    id: "fomo",
    title: "FOMO Entries",
    severity: fomo > 8 ? "high" : "medium",
    description: `${fomo} trades tagged with FOMO. Chasing price kills your edge.`,
    metric: `${((fomo / closed.length) * 100).toFixed(0)}% of trades`,
    suggestion: "Set a rule: no entries after the first 30% of the move. Wait for retracement.",
  });

  // Early exits: winners closed before hitting 1R
  const early = withMetrics.filter(x => x.pnlNet > 0 && x.riskReward !== null && x.riskReward < 0.8).length;
  if (early >= 3) patterns.push({
    id: "early_exit",
    title: "Cutting Winners Short",
    severity: "medium",
    description: `${early} winning trades closed before reaching 1R. You're leaving money on the table.`,
    metric: `${early} early exits`,
    suggestion: "Use trailing stops. Only take manual profits at pre-defined 1R+ levels.",
  });

  // Late exits: big losses beyond 1R
  const lateExits = withMetrics.filter(x => {
    if (x.pnlNet >= 0 || !x.trade.stop_loss) return false;
    const risk = Math.abs(x.trade.entry_price - x.trade.stop_loss) * x.trade.position_size;
    return risk > 0 && Math.abs(x.pnlNet) > risk * 1.3;
  }).length;
  if (lateExits >= 2) patterns.push({
    id: "late_exit",
    title: "Not Honoring Stops",
    severity: "high",
    description: `${lateExits} trades where your loss exceeded planned risk. Moving stops = broken discipline.`,
    metric: `${lateExits} instances`,
    suggestion: "Use hard stops in the platform. Never widen a stop once placed.",
  });

  // Session weakness
  const sessions = ["asia", "london", "ny"] as const;
  const sessionPerf: { s: string; wr: number; pnl: number; n: number }[] = [];
  sessions.forEach(s => {
    const list = withMetrics.filter(x => x.trade.session_tag === s);
    if (list.length >= 3) {
      const wins = list.filter(x => x.pnlNet > 0).length;
      const pnl = list.reduce((sum, x) => sum + x.pnlNet, 0);
      sessionPerf.push({ s, wr: (wins / list.length) * 100, pnl, n: list.length });
    }
  });
  const worstSession = sessionPerf.sort((a, b) => a.pnl - b.pnl)[0];
  if (worstSession && worstSession.pnl < 0) patterns.push({
    id: "session_weak",
    title: `Weakness in ${worstSession.s.toUpperCase()} Session`,
    severity: "medium",
    description: `${worstSession.n} trades in ${worstSession.s.toUpperCase()} with ${worstSession.wr.toFixed(0)}% win rate and negative P&L.`,
    metric: `$${worstSession.pnl.toFixed(0)} loss`,
    suggestion: `Skip the ${worstSession.s.toUpperCase()} session for 2 weeks. Focus on your best sessions only.`,
  });

  // Day of week
  const dow: Record<number, { n: number; wins: number; pnl: number }> = {};
  withMetrics.forEach(x => {
    const d = new Date(x.trade.entry_date).getDay();
    dow[d] = dow[d] || { n: 0, wins: 0, pnl: 0 };
    dow[d].n++;
    if (x.pnlNet > 0) dow[d].wins++;
    dow[d].pnl += x.pnlNet;
  });
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const worstDay = Object.entries(dow).filter(([, v]) => v.n >= 3).sort((a, b) => a[1].pnl - b[1].pnl)[0];
  if (worstDay && worstDay[1].pnl < 0) patterns.push({
    id: "dow_weak",
    title: `${dayNames[+worstDay[0]]} Weakness`,
    severity: "low",
    description: `Your ${dayNames[+worstDay[0]]}s are consistently unprofitable across ${worstDay[1].n} trades.`,
    metric: `$${worstDay[1].pnl.toFixed(0)} on ${dayNames[+worstDay[0]]}s`,
    suggestion: `Consider not trading on ${dayNames[+worstDay[0]]}s or reducing size by 50%.`,
  });

  return patterns;
}

// ========================================================================
// TILT DETECTION
// ========================================================================

export type TiltSignal = "loss_chasing" | "greed" | "fear" | "overconfidence" | "frustration" | "fatigue";

export interface TiltResult {
  level: "safe" | "caution" | "danger";
  score: number; // 0-100 higher = worse
  signals: { type: TiltSignal; label: string; evidence: string }[];
  recommendation: string;
}

function _detectTilt(trades: Trade[]): TiltResult {
  const closed = trades.filter(t => t.exit_price !== null);
  const signals: TiltResult["signals"] = [];
  if (closed.length < 3) {
    return { level: "safe", score: 0, signals, recommendation: "Not enough data. Log more trades to unlock tilt detection." };
  }

  // Sort by datetime desc, focus on last 24h + last 10 trades
  const sorted = [...closed]
    .map(t => ({ t, ...calculateTradeMetrics(t) }))
    .sort((a, b) => new Date(b.t.entry_date + "T" + (b.t.entry_time || "23:59")).getTime()
                  - new Date(a.t.entry_date + "T" + (a.t.entry_time || "23:59")).getTime());
  const recent = sorted.slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const todayTrades = sorted.filter(x => x.t.entry_date === today);

  let score = 0;

  // Loss chasing: 2+ losses in a row + increasing size
  const lastThree = recent.slice(0, 3);
  const losses = lastThree.filter(x => x.pnlNet < 0);
  if (losses.length >= 2 && recent.length >= 3) {
    const sizeUp = recent[0].t.position_size > recent[Math.min(2, recent.length - 1)].t.position_size;
    if (sizeUp) {
      score += 30;
      signals.push({
        type: "loss_chasing",
        label: "Loss Chasing",
        evidence: `${losses.length} of your last 3 trades were losses and you've increased position size.`,
      });
    }
  }

  // Greed: recent big winner followed by oversized trade
  const bigWin = recent.find(x => x.pnlNet > 0);
  if (bigWin && recent[0].pnlNet !== bigWin.pnlNet) {
    const avgSize = closed.reduce((s, t) => s + t.position_size, 0) / closed.length;
    if (recent[0].t.position_size > avgSize * 1.5) {
      score += 20;
      signals.push({
        type: "greed",
        label: "Greed",
        evidence: `You upsized to ${(recent[0].t.position_size / avgSize).toFixed(1)}x average after a winner.`,
      });
    }
  }

  // Fear: cutting winners way short
  const earlyWins = recent.filter(x => x.pnlNet > 0 && x.riskReward !== null && x.riskReward < 0.5).length;
  if (earlyWins >= 3) {
    score += 15;
    signals.push({
      type: "fear",
      label: "Fear",
      evidence: `You closed ${earlyWins} recent winners at less than 0.5R. You don't trust your setups.`,
    });
  }

  // Overconfidence: 3+ wins in a row + upsizing
  const winStreak = (() => {
    let c = 0; for (const x of recent) { if (x.pnlNet > 0) c++; else break; } return c;
  })();
  if (winStreak >= 3) {
    const avgSize = closed.reduce((s, t) => s + t.position_size, 0) / closed.length;
    if (recent[0].t.position_size > avgSize * 1.3) {
      score += 20;
      signals.push({
        type: "overconfidence",
        label: "Overconfidence",
        evidence: `${winStreak} wins in a row and you're trading ${(recent[0].t.position_size / avgSize).toFixed(1)}x average size.`,
      });
    }
  }

  // Frustration: revenge or greed emotion tags recently
  const badEmo = recent.filter(x => x.t.emotion_tag && ["revenge", "fomo", "greed"].includes(x.t.emotion_tag)).length;
  if (badEmo >= 2) {
    score += 15;
    signals.push({
      type: "frustration",
      label: "Frustration",
      evidence: `${badEmo} recent trades tagged with revenge, FOMO or greed emotions.`,
    });
  }

  // Fatigue: too many trades today
  if (todayTrades.length >= 8) {
    score += 20;
    signals.push({
      type: "fatigue",
      label: "Fatigue",
      evidence: `${todayTrades.length} trades already today — decision quality drops after 6.`,
    });
  }

  score = Math.min(score, 100);
  const level: TiltResult["level"] = score >= 50 ? "danger" : score >= 25 ? "caution" : "safe";
  const recommendation =
    level === "danger" ? "STOP TRADING. Enable Risk Lockdown, close your platform, and journal what triggered this."
    : level === "caution" ? "Cut position size by 50% and take a 30-minute break before your next trade."
    : "You're in a healthy trading state. Stay disciplined.";

  return { level, score, signals, recommendation };
}

// ========================================================================
// TRADE DNA
// ========================================================================

export interface TradeDNA {
  archetype: string;
  strengths: string[];
  weaknesses: string[];
  bestSession: string;
  worstSession: string;
  avgHoldMin: number;
  preferredDirection: "long" | "short" | "balanced";
  topInstrument: string;
  aggressivenessScore: number; // 0-100
}

function _calculateTradeDNA(trades: Trade[]): TradeDNA {
  const closed = trades.filter(t => t.exit_price !== null);
  if (closed.length === 0) {
    return {
      archetype: "Unwritten",
      strengths: [],
      weaknesses: ["Not enough data — log trades to reveal your DNA."],
      bestSession: "-", worstSession: "-", avgHoldMin: 0,
      preferredDirection: "balanced", topInstrument: "-", aggressivenessScore: 0,
    };
  }
  const m = calculateAdvancedMetrics(trades);

  const sessions = Object.entries(m.sessionStats).filter(([k]) => k !== "unknown");
  const bestSession = sessions.sort((a, b) => b[1].pnl - a[1].pnl)[0]?.[0] || "-";
  const worstSession = sessions.sort((a, b) => a[1].pnl - b[1].pnl)[0]?.[0] || "-";

  const longs = closed.filter(t => t.position_type === "long").length;
  const shorts = closed.filter(t => t.position_type === "short").length;
  const preferredDirection: TradeDNA["preferredDirection"] = longs > shorts * 1.3 ? "long" : shorts > longs * 1.3 ? "short" : "balanced";

  const topInstrument = Object.entries(m.instrumentStats).sort((a, b) => b[1].trades - a[1].trades)[0]?.[0] || "-";

  const aggressivenessScore = Math.round(Math.min(100,
    (m.tradesPerDay * 8) + (m.avgTradeDuration < 15 ? 30 : 0) + (m.maxDrawdownPercent * 0.5)
  ));

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  if (m.winRate >= 55) strengths.push(`Strong ${m.winRate.toFixed(0)}% win rate`);
  if (m.profitFactor >= 1.5) strengths.push(`Profit factor ${m.profitFactor.toFixed(2)}`);
  if (m.avgRR >= 2) strengths.push(`Excellent ${m.avgRR.toFixed(1)}R average`);
  if (m.maxConsecutiveWins >= 5) strengths.push(`${m.maxConsecutiveWins}-trade win streaks`);

  if (m.winRate < 45) weaknesses.push(`Win rate ${m.winRate.toFixed(0)}% below breakeven zone`);
  if (m.profitFactor < 1) weaknesses.push(`Profit factor ${m.profitFactor.toFixed(2)} — losing edge`);
  if (m.avgRR < 1) weaknesses.push(`Poor ${m.avgRR.toFixed(1)}R average`);
  if (m.maxConsecutiveLosses >= 5) weaknesses.push(`${m.maxConsecutiveLosses}-trade loss streaks`);
  if (m.maxDrawdownPercent > 20) weaknesses.push(`Deep ${m.maxDrawdownPercent.toFixed(0)}% drawdown`);

  let archetype = "Balanced Operator";
  if (aggressivenessScore > 70 && m.avgTradeDuration < 15) archetype = "Scalper Sniper";
  else if (aggressivenessScore > 60 && m.winRate < 50) archetype = "Aggressive Gunslinger";
  else if (m.avgTradeDuration > 240 && m.avgRR >= 2) archetype = "Patient Swing Trader";
  else if (m.winRate >= 60 && m.profitFactor >= 2) archetype = "Precision Executor";
  else if (m.maxDrawdownPercent > 25) archetype = "High-Volatility Risk-Taker";
  else if (m.tradesPerDay < 2 && m.avgRR >= 2) archetype = "Sniper";

  return {
    archetype,
    strengths,
    weaknesses,
    bestSession,
    worstSession,
    avgHoldMin: Math.round(m.avgTradeDuration),
    preferredDirection,
    topInstrument,
    aggressivenessScore,
  };
}

// ========================================================================
// COACH CONTEXT — summarize for LLM
// ========================================================================

function _buildCoachContext(trades: Trade[]): string {
  const closed = trades.filter(t => t.exit_price !== null);
  if (closed.length === 0) return "The user has no closed trades yet.";
  const m = calculateAdvancedMetrics(trades);
  const scores = calculateBehavioralScores(trades);
  const tilt = detectTilt(trades);
  const patterns = detectPatterns(trades);
  const dna = calculateTradeDNA(trades);

  return `TRADER PROFILE
- Closed trades: ${m.totalTrades}
- Win rate: ${m.winRate.toFixed(1)}%
- Profit factor: ${m.profitFactor.toFixed(2)}
- Net P&L: $${m.netProfit.toFixed(0)}
- Avg R:R: ${m.avgRR.toFixed(2)}
- Max drawdown: ${m.maxDrawdownPercent.toFixed(1)}%
- Max consecutive losses: ${m.maxConsecutiveLosses}
- Archetype: ${dna.archetype}
- Best session: ${dna.bestSession} | Worst: ${dna.worstSession}

BEHAVIORAL SCORES (0-100)
Discipline ${scores.discipline} | Consistency ${scores.consistency} | Risk ${scores.risk} | Execution ${scores.execution} | Patience ${scores.patience} | Focus ${scores.focus} | Psychology ${scores.psychology} | OVERALL ${scores.overall}

TILT: ${tilt.level.toUpperCase()} (score ${tilt.score}). Signals: ${tilt.signals.map(s => s.label).join(", ") || "none"}.

DETECTED PATTERNS:
${patterns.map(p => `- ${p.title} (${p.severity}): ${p.description}`).join("\n") || "- None detected"}`;
}

export const calculateBehavioralScores = memo(_calculateBehavioralScores);
export const detectPatterns = memo(_detectPatterns);
export const detectTilt = memo(_detectTilt);
export const calculateTradeDNA = memo(_calculateTradeDNA);
export const buildCoachContext = memo(_buildCoachContext);
