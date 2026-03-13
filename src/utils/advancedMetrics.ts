import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "./tradeCalculations";

export interface AdvancedPortfolioMetrics {
  // Core (existing)
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  breakEvenTrades: number;
  winRate: number;
  lossRate: number;
  breakEvenRate: number;
  totalPnL: number;
  netProfit: number;
  grossProfit: number;
  grossLoss: number;
  avgWin: number;
  avgLoss: number;
  largestWin: number;
  largestLoss: number;
  profitFactor: number;
  expectancy: number;
  avgRR: number;

  // Risk
  maxDrawdown: number;
  maxDrawdownPercent: number;
  maxConsecutiveWins: number;
  maxConsecutiveLosses: number;
  avgRiskPerTrade: number;
  recoveryFactor: number;

  // Ratios
  sharpeRatio: number;
  sortinoRatio: number;
  calmarRatio: number;
  winLossRatio: number;

  // Activity
  avgTradeDuration: number; // minutes
  tradesPerDay: number;
  tradesPerWeek: number;
  tradesPerMonth: number;
  avgHoldTime: string;

  // Fees
  totalFees: number;
  totalSwap: number;
  totalCommission: number;
  feesImpactPercent: number;

  // Time-based
  bestDay: string;
  worstDay: string;
  bestMonth: string;
  worstMonth: string;
  profitableMonths: number;
  unprofitableMonths: number;

  // Session analysis
  sessionStats: Record<string, { trades: number; winRate: number; pnl: number }>;
  hourlyStats: Record<number, { trades: number; winRate: number; pnl: number }>;

  // By instrument
  instrumentStats: Record<string, { trades: number; winRate: number; pnl: number; avgRR: number }>;

  // Streaks
  currentStreak: { type: "win" | "loss"; count: number };

  // Advanced
  kellyPercent: number;
  payoffRatio: number;
  exposure: number;
  roi: number;
}

export function calculateAdvancedMetrics(trades: Trade[]): AdvancedPortfolioMetrics {
  const closed = trades.filter(t => t.exit_price !== null);
  const metrics = closed.map(t => ({ trade: t, ...calculateTradeMetrics(t) }));

  const wins = metrics.filter(m => m.pnlNet > 0);
  const losses = metrics.filter(m => m.pnlNet < 0);
  const breakEvens = metrics.filter(m => m.pnlNet === 0);

  const grossProfit = wins.reduce((s, m) => s + m.pnlNet, 0);
  const grossLoss = Math.abs(losses.reduce((s, m) => s + m.pnlNet, 0));
  const totalPnL = grossProfit - grossLoss;

  const winRate = closed.length > 0 ? (wins.length / closed.length) * 100 : 0;
  const lossRate = closed.length > 0 ? (losses.length / closed.length) * 100 : 0;
  const breakEvenRate = closed.length > 0 ? (breakEvens.length / closed.length) * 100 : 0;

  const avgWin = wins.length > 0 ? grossProfit / wins.length : 0;
  const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;

  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;
  const expectancy = closed.length > 0 ? totalPnL / closed.length : 0;

  const rrValues = metrics.map(m => m.riskReward).filter((r): r is number => r !== null);
  const avgRR = rrValues.length > 0 ? rrValues.reduce((s, r) => s + r, 0) / rrValues.length : 0;

  const largestWin = wins.length > 0 ? Math.max(...wins.map(m => m.pnlNet)) : 0;
  const largestLoss = losses.length > 0 ? Math.min(...losses.map(m => m.pnlNet)) : 0;

  // Drawdown
  let peak = 0, maxDD = 0, equity = 0;
  const pnlSeries: number[] = [];
  const sortedMetrics = [...metrics].sort((a, b) => 
    new Date(a.trade.entry_date).getTime() - new Date(b.trade.entry_date).getTime()
  );
  for (const m of sortedMetrics) {
    equity += m.pnlNet;
    pnlSeries.push(m.pnlNet);
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDD) maxDD = dd;
  }
  const maxDrawdownPercent = peak > 0 ? (maxDD / peak) * 100 : 0;

  // Consecutive wins/losses
  let maxConsW = 0, maxConsL = 0, curW = 0, curL = 0;
  let currentStreak: { type: "win" | "loss"; count: number } = { type: "win", count: 0 };
  for (const m of sortedMetrics) {
    if (m.pnlNet > 0) { curW++; curL = 0; currentStreak = { type: "win", count: curW }; }
    else if (m.pnlNet < 0) { curL++; curW = 0; currentStreak = { type: "loss", count: curL }; }
    else { curW = 0; curL = 0; }
    maxConsW = Math.max(maxConsW, curW);
    maxConsL = Math.max(maxConsL, curL);
  }

  // Sharpe Ratio (annualized, assuming daily returns)
  const meanReturn = pnlSeries.length > 0 ? pnlSeries.reduce((s, r) => s + r, 0) / pnlSeries.length : 0;
  const stdDev = pnlSeries.length > 1
    ? Math.sqrt(pnlSeries.reduce((s, r) => s + (r - meanReturn) ** 2, 0) / (pnlSeries.length - 1))
    : 0;
  const sharpeRatio = stdDev > 0 ? (meanReturn / stdDev) * Math.sqrt(252) : 0;

  // Sortino Ratio (only downside deviation)
  const downsideReturns = pnlSeries.filter(r => r < 0);
  const downsideDev = downsideReturns.length > 1
    ? Math.sqrt(downsideReturns.reduce((s, r) => s + r ** 2, 0) / downsideReturns.length)
    : 0;
  const sortinoRatio = downsideDev > 0 ? (meanReturn / downsideDev) * Math.sqrt(252) : 0;

  // Calmar Ratio
  const calmarRatio = maxDD > 0 ? totalPnL / maxDD : 0;

  // Recovery Factor
  const recoveryFactor = maxDD > 0 ? totalPnL / maxDD : 0;

  // Win/Loss ratio
  const winLossRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

  // Kelly %
  const kellyPercent = winRate > 0 && avgLoss > 0
    ? ((winRate / 100) - ((1 - winRate / 100) / (avgWin / avgLoss))) * 100
    : 0;

  // Payoff ratio
  const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

  // Trade duration
  const durations = closed
    .filter(t => t.entry_date && t.exit_date)
    .map(t => {
      const open = new Date(t.entry_date);
      const close = new Date(t.exit_date!);
      return (close.getTime() - open.getTime()) / 60000;
    })
    .filter(d => d > 0);
  const avgTradeDuration = durations.length > 0 ? durations.reduce((s, d) => s + d, 0) / durations.length : 0;

  // Format avg hold time
  const totalMins = Math.round(avgTradeDuration);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  const avgHoldTime = days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  // Trades frequency
  const dates = closed.map(t => new Date(t.entry_date).getTime());
  const dateRange = dates.length > 1 ? (Math.max(...dates) - Math.min(...dates)) / 86400000 : 1;
  const tradesPerDay = dateRange > 0 ? closed.length / Math.max(dateRange, 1) : closed.length;
  const tradesPerWeek = tradesPerDay * 7;
  const tradesPerMonth = tradesPerDay * 30;

  // Fees
  const totalFees = closed.reduce((s, t) => s + (t.fees || 0), 0);
  const totalSwap = closed.reduce((s, t) => s + ((t as any).swap || 0), 0);
  const totalCommission = closed.reduce((s, t) => s + ((t as any).commission || 0), 0);
  const feesImpactPercent = grossProfit > 0 ? (totalFees / grossProfit) * 100 : 0;

  // Time-based: by day
  const dailyPnL: Record<string, number> = {};
  const monthlyPnL: Record<string, number> = {};
  for (const m of metrics) {
    const day = m.trade.entry_date;
    dailyPnL[day] = (dailyPnL[day] || 0) + m.pnlNet;
    const month = day.slice(0, 7);
    monthlyPnL[month] = (monthlyPnL[month] || 0) + m.pnlNet;
  }
  const dayEntries = Object.entries(dailyPnL);
  const bestDay = dayEntries.length > 0 ? dayEntries.reduce((a, b) => a[1] > b[1] ? a : b)[0] : "-";
  const worstDay = dayEntries.length > 0 ? dayEntries.reduce((a, b) => a[1] < b[1] ? a : b)[0] : "-";

  const monthEntries = Object.entries(monthlyPnL);
  const bestMonth = monthEntries.length > 0 ? monthEntries.reduce((a, b) => a[1] > b[1] ? a : b)[0] : "-";
  const worstMonth = monthEntries.length > 0 ? monthEntries.reduce((a, b) => a[1] < b[1] ? a : b)[0] : "-";
  const profitableMonths = monthEntries.filter(([, v]) => v > 0).length;
  const unprofitableMonths = monthEntries.filter(([, v]) => v < 0).length;

  // Session stats
  const sessionStats: Record<string, { trades: number; wins: number; pnl: number }> = {};
  for (const m of metrics) {
    const session = m.trade.session_tag || "unknown";
    if (!sessionStats[session]) sessionStats[session] = { trades: 0, wins: 0, pnl: 0 };
    sessionStats[session].trades++;
    if (m.pnlNet > 0) sessionStats[session].wins++;
    sessionStats[session].pnl += m.pnlNet;
  }
  const sessionResult: Record<string, { trades: number; winRate: number; pnl: number }> = {};
  for (const [k, v] of Object.entries(sessionStats)) {
    sessionResult[k] = { trades: v.trades, winRate: v.trades > 0 ? (v.wins / v.trades) * 100 : 0, pnl: v.pnl };
  }

  // Hourly stats
  const hourlyStats: Record<number, { trades: number; wins: number; pnl: number }> = {};
  for (const m of metrics) {
    const timeStr = m.trade.entry_time;
    let hour = 0;
    if (timeStr) {
      const parts = timeStr.split(":");
      hour = parseInt(parts[0]) || 0;
    }
    if (!hourlyStats[hour]) hourlyStats[hour] = { trades: 0, wins: 0, pnl: 0 };
    hourlyStats[hour].trades++;
    if (m.pnlNet > 0) hourlyStats[hour].wins++;
    hourlyStats[hour].pnl += m.pnlNet;
  }
  const hourlyResult: Record<number, { trades: number; winRate: number; pnl: number }> = {};
  for (const [k, v] of Object.entries(hourlyStats)) {
    hourlyResult[Number(k)] = { trades: v.trades, winRate: v.trades > 0 ? (v.wins / v.trades) * 100 : 0, pnl: v.pnl };
  }

  // Instrument stats
  const instrumentMap: Record<string, { trades: number; wins: number; pnl: number; rrs: number[] }> = {};
  for (const m of metrics) {
    const inst = m.trade.instrument;
    if (!instrumentMap[inst]) instrumentMap[inst] = { trades: 0, wins: 0, pnl: 0, rrs: [] };
    instrumentMap[inst].trades++;
    if (m.pnlNet > 0) instrumentMap[inst].wins++;
    instrumentMap[inst].pnl += m.pnlNet;
    if (m.riskReward !== null) instrumentMap[inst].rrs.push(m.riskReward);
  }
  const instrumentStats: Record<string, { trades: number; winRate: number; pnl: number; avgRR: number }> = {};
  for (const [k, v] of Object.entries(instrumentMap)) {
    instrumentStats[k] = {
      trades: v.trades,
      winRate: v.trades > 0 ? (v.wins / v.trades) * 100 : 0,
      pnl: v.pnl,
      avgRR: v.rrs.length > 0 ? v.rrs.reduce((s, r) => s + r, 0) / v.rrs.length : 0,
    };
  }

  // Avg risk per trade
  const riskPerTrades = closed.filter(t => t.stop_loss && t.entry_price).map(t => {
    return Math.abs(t.entry_price - t.stop_loss!) * t.position_size;
  });
  const avgRiskPerTrade = riskPerTrades.length > 0 ? riskPerTrades.reduce((s, r) => s + r, 0) / riskPerTrades.length : 0;

  // Exposure
  const exposure = closed.length > 0
    ? closed.reduce((s, t) => s + t.entry_price * t.position_size, 0) / closed.length
    : 0;

  // ROI
  const totalInvested = closed.reduce((s, t) => s + t.entry_price * t.position_size, 0);
  const roi = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;

  return {
    totalTrades: closed.length,
    winningTrades: wins.length,
    losingTrades: losses.length,
    breakEvenTrades: breakEvens.length,
    winRate,
    lossRate,
    breakEvenRate,
    totalPnL,
    netProfit: totalPnL,
    grossProfit,
    grossLoss,
    avgWin,
    avgLoss,
    largestWin,
    largestLoss,
    profitFactor,
    expectancy,
    avgRR,
    maxDrawdown: maxDD,
    maxDrawdownPercent,
    maxConsecutiveWins: maxConsW,
    maxConsecutiveLosses: maxConsL,
    avgRiskPerTrade,
    recoveryFactor,
    sharpeRatio,
    sortinoRatio,
    calmarRatio,
    winLossRatio,
    avgTradeDuration,
    tradesPerDay,
    tradesPerWeek,
    tradesPerMonth,
    avgHoldTime,
    totalFees,
    totalSwap,
    totalCommission,
    feesImpactPercent,
    bestDay,
    worstDay,
    bestMonth,
    worstMonth,
    profitableMonths,
    unprofitableMonths,
    sessionStats: sessionResult,
    hourlyStats: hourlyResult,
    instrumentStats,
    currentStreak,
    kellyPercent,
    payoffRatio,
    exposure,
    roi,
  };
}
