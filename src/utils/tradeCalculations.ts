import { Trade } from "@/hooks/useTrades";
import { calculatePnL } from "@/utils/pnlCalculator";

export interface TradeMetrics {
  pnl: number;
  pnlNet: number;
  riskReward: number | null;
  percentGain: number;
  isWin: boolean;
}

export const calculateTradeMetrics = (trade: Trade): TradeMetrics => {
  const r = calculatePnL({
    instrument: trade.instrument,
    direction: (trade.position_type as any) || "long",
    entryPrice: trade.entry_price,
    exitPrice: trade.exit_price ?? null,
    stopLoss: trade.stop_loss ?? null,
    target: trade.target ?? null,
    lots: trade.position_size,
    fees: trade.fees || 0,
  });
  return {
    pnl: r.grossPnL,
    pnlNet: r.netPnL,
    riskReward: r.rrPlanned,
    percentGain: r.percentGain,
    isWin: r.isWin,
  };
};

export interface PortfolioMetrics {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalPnL: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
  expectancy: number;
  avgRR: number;
  largestWin: number;
  largestLoss: number;
}

export const calculatePortfolioMetrics = (trades: Trade[]): PortfolioMetrics => {
  const closedTrades = trades.filter(t => t.exit_price !== null);
  
  const metrics = closedTrades.map(calculateTradeMetrics);
  const winningTrades = metrics.filter(m => m.isWin);
  const losingTrades = metrics.filter(m => !m.isWin);

  const totalWins = winningTrades.reduce((sum, m) => sum + m.pnlNet, 0);
  const totalLosses = Math.abs(losingTrades.reduce((sum, m) => sum + m.pnlNet, 0));
  const totalPnL = totalWins - totalLosses;

  const avgWin = winningTrades.length > 0 
    ? totalWins / winningTrades.length 
    : 0;
  
  const avgLoss = losingTrades.length > 0 
    ? totalLosses / losingTrades.length 
    : 0;

  const winRate = closedTrades.length > 0 
    ? (winningTrades.length / closedTrades.length) * 100 
    : 0;

  const profitFactor = totalLosses > 0 
    ? totalWins / totalLosses 
    : totalWins > 0 ? Infinity : 0;

  const expectancy = closedTrades.length > 0 
    ? totalPnL / closedTrades.length 
    : 0;

  const rrValues = metrics.map(m => m.riskReward).filter((rr): rr is number => rr !== null);
  const avgRR = rrValues.length > 0 
    ? rrValues.reduce((sum, rr) => sum + rr, 0) / rrValues.length 
    : 0;

  const largestWin = winningTrades.length > 0 
    ? Math.max(...winningTrades.map(m => m.pnlNet)) 
    : 0;

  const largestLoss = losingTrades.length > 0 
    ? Math.min(...losingTrades.map(m => m.pnlNet)) 
    : 0;

  return {
    totalTrades: closedTrades.length,
    winningTrades: winningTrades.length,
    losingTrades: losingTrades.length,
    winRate,
    totalPnL,
    avgWin,
    avgLoss,
    profitFactor,
    expectancy,
    avgRR,
    largestWin,
    largestLoss,
  };
};
