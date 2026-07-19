import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "./tradeCalculations";

export interface PerformanceLabMetrics {
  totalTrades: number;
  totalPnL: number;
  expectancy: number;
  sharpe: number;
  sortino: number;
  calmar: number;
  recoveryFactor: number;
  kelly: number;
  riskOfRuin: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  cagr: number;
}

const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const stdev = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
};

export function computePerformanceLab(trades: Trade[], startingBalance = 10000): PerformanceLabMetrics {
  const closed = trades
    .filter((t) => t.exit_price !== null)
    .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime());

  const pnls = closed.map((t) => calculateTradeMetrics(t).pnlNet);
  const returns = pnls.map((p) => p / startingBalance);
  const wins = pnls.filter((p) => p > 0);
  const losses = pnls.filter((p) => p < 0);

  const totalPnL = pnls.reduce((s, v) => s + v, 0);
  const winRate = pnls.length ? (wins.length / pnls.length) * 100 : 0;
  const avgWin = wins.length ? wins.reduce((s, v) => s + v, 0) / wins.length : 0;
  const avgLoss = losses.length ? Math.abs(losses.reduce((s, v) => s + v, 0) / losses.length) : 0;
  const grossW = wins.reduce((s, v) => s + v, 0);
  const grossL = Math.abs(losses.reduce((s, v) => s + v, 0));
  const profitFactor = grossL > 0 ? grossW / grossL : grossW > 0 ? 99 : 0;
  const expectancy = (winRate / 100) * avgWin - (1 - winRate / 100) * avgLoss;

  // Equity curve + drawdown
  let equity = startingBalance;
  let peak = startingBalance;
  let maxDD = 0;
  let maxDDPct = 0;
  for (const p of pnls) {
    equity += p;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDD) { maxDD = dd; maxDDPct = (dd / peak) * 100; }
  }

  // Sharpe: annualized assuming ~252 trading days; treat each trade as a day proxy
  const sd = stdev(returns);
  const sharpe = sd > 0 ? (mean(returns) / sd) * Math.sqrt(252) : 0;

  // Sortino: downside deviation
  const downside = returns.filter((r) => r < 0);
  const dsd = stdev(downside);
  const sortino = dsd > 0 ? (mean(returns) / dsd) * Math.sqrt(252) : 0;

  // Calmar: return / max DD %
  const totalReturnPct = (totalPnL / startingBalance) * 100;
  const calmar = maxDDPct > 0 ? totalReturnPct / maxDDPct : 0;

  const recoveryFactor = maxDD > 0 ? totalPnL / maxDD : 0;

  // Kelly Criterion: f = W - (1-W)/R where R = avgWin/avgLoss
  const R = avgLoss > 0 ? avgWin / avgLoss : 0;
  const w = winRate / 100;
  const kelly = R > 0 ? Math.max(0, Math.min(1, w - (1 - w) / R)) * 100 : 0;

  // Risk of Ruin (simplified two-outcome model with fractional risk 2%)
  const riskFrac = 0.02;
  const edge = w - (1 - w);
  const riskOfRuin =
    edge <= 0
      ? 100
      : Math.max(0, Math.min(100, Math.pow((1 - edge) / (1 + edge), 1 / riskFrac) * 100));

  // CAGR: crude, based on days spanned
  const firstD = closed[0]?.entry_date ? new Date(closed[0].entry_date).getTime() : Date.now();
  const lastD = closed[closed.length - 1]?.entry_date ? new Date(closed[closed.length - 1].entry_date).getTime() : Date.now();
  const years = Math.max((lastD - firstD) / (1000 * 60 * 60 * 24 * 365), 1 / 365);
  const endBal = startingBalance + totalPnL;
  const cagr = endBal > 0 && startingBalance > 0 ? (Math.pow(endBal / startingBalance, 1 / years) - 1) * 100 : 0;

  return {
    totalTrades: pnls.length, totalPnL, expectancy,
    sharpe, sortino, calmar, recoveryFactor, kelly, riskOfRuin,
    maxDrawdown: maxDD, maxDrawdownPct: maxDDPct,
    winRate, profitFactor, avgWin, avgLoss, cagr,
  };
}

/** Monte Carlo simulation — resample historical trade P&Ls to model future equity paths. */
export interface MonteCarloResult {
  paths: number[][]; // sampled equity curves
  median: number;
  p5: number;
  p95: number;
  ruinProbability: number; // % of paths that dropped >= 50% from start
  worstDrawdown: number;
}

export function runMonteCarlo(
  trades: Trade[],
  startingBalance = 10000,
  simulations = 500,
  horizon = 100
): MonteCarloResult {
  const pnls = trades
    .filter((t) => t.exit_price !== null)
    .map((t) => calculateTradeMetrics(t).pnlNet);
  if (pnls.length < 5) {
    return { paths: [], median: startingBalance, p5: startingBalance, p95: startingBalance, ruinProbability: 0, worstDrawdown: 0 };
  }

  const ruinLevel = startingBalance * 0.5;
  const finalBalances: number[] = [];
  const paths: number[][] = [];
  let ruins = 0;
  let worstDD = 0;

  for (let s = 0; s < simulations; s++) {
    let balance = startingBalance;
    let peak = startingBalance;
    let hitRuin = false;
    const path: number[] = [balance];
    for (let i = 0; i < horizon; i++) {
      const sample = pnls[Math.floor(Math.random() * pnls.length)];
      balance += sample;
      path.push(balance);
      if (balance > peak) peak = balance;
      const dd = ((peak - balance) / peak) * 100;
      if (dd > worstDD) worstDD = dd;
      if (balance <= ruinLevel) hitRuin = true;
    }
    if (hitRuin) ruins++;
    finalBalances.push(balance);
    if (s < 60) paths.push(path); // keep a subset for visualization
  }

  finalBalances.sort((a, b) => a - b);
  const q = (p: number) => finalBalances[Math.floor(finalBalances.length * p)];
  return {
    paths,
    median: q(0.5),
    p5: q(0.05),
    p95: q(0.95),
    ruinProbability: (ruins / simulations) * 100,
    worstDrawdown: worstDD,
  };
}
