import { Trade } from "@/hooks/useTrades";

export interface TradeMetrics {
  pnl: number;
  pnlNet: number;
  riskReward: number | null;
  percentGain: number;
  isWin: boolean;
}

export const calculateTradeMetrics = (trade: Trade): TradeMetrics => {
  const { 
    entry_price, 
    exit_price, 
    position_size, 
    fees, 
    position_type,
    stop_loss,
    target 
  } = trade;

  // Calculate gross PnL
  let pnl = 0;
  if (exit_price) {
    if (position_type === 'long') {
      pnl = (exit_price - entry_price) * position_size;
    } else if (position_type === 'short') {
      pnl = (entry_price - exit_price) * position_size;
    }
  }

  // Calculate net PnL (after fees)
  const pnlNet = pnl - (fees || 0);

  // Calculate % Gain/Loss
  const percentGain = ((pnl / (entry_price * position_size)) * 100);

  // Calculate Risk-Reward Ratio
  let riskReward: number | null = null;
  if (stop_loss && target && exit_price) {
    const risk = Math.abs(entry_price - stop_loss) * position_size;
    const reward = Math.abs(target - entry_price) * position_size;
    riskReward = risk > 0 ? reward / risk : null;
  }

  const isWin = pnlNet > 0;

  return {
    pnl,
    pnlNet,
    riskReward,
    percentGain,
    isWin,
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
