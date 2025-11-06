import { Card } from "@/components/ui/card";
import { BacktestTrade } from "@/hooks/useBacktestTrades";
import { TrendingUp, TrendingDown, Target, DollarSign, Minus } from "lucide-react";

interface BacktestAnalyticsProps {
  trades: BacktestTrade[];
}

export const BacktestAnalytics = ({ trades }: BacktestAnalyticsProps) => {
  const metrics = calculateMetrics(trades);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Target className="w-4 h-4 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Total Trades</p>
        </div>
        <p className="text-2xl font-bold">{metrics.totalTrades}</p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-4 h-4 text-success" />
          <p className="text-sm text-muted-foreground">Win Rate</p>
        </div>
        <p className="text-2xl font-bold text-success">{metrics.winRate}%</p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <DollarSign className="w-4 h-4 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Total P&L</p>
        </div>
        <p className={`text-2xl font-bold ${metrics.totalPnl > 0 ? 'text-success' : metrics.totalPnl < 0 ? 'text-destructive' : ''}`}>
          ${metrics.totalPnl.toFixed(2)}
        </p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Target className="w-4 h-4 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Avg R:R</p>
        </div>
        <p className="text-2xl font-bold">{metrics.avgRR.toFixed(2)}</p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-4 h-4 text-success" />
          <p className="text-sm text-muted-foreground">Avg Win</p>
        </div>
        <p className="text-2xl font-bold text-success">${metrics.avgWin.toFixed(2)}</p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <TrendingDown className="w-4 h-4 text-destructive" />
          <p className="text-sm text-muted-foreground">Avg Loss</p>
        </div>
        <p className="text-2xl font-bold text-destructive">${metrics.avgLoss.toFixed(2)}</p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Minus className="w-4 h-4 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Breakeven</p>
        </div>
        <p className="text-2xl font-bold">{metrics.breakevenCount}</p>
      </Card>
    </div>
  );
};

function calculateMetrics(trades: BacktestTrade[]) {
  const completedTrades = trades.filter(t => t.exit_price && t.pnl !== null);
  const wins = completedTrades.filter(t => t.result === 'win');
  const losses = completedTrades.filter(t => t.result === 'loss');

  const totalPnl = completedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const winRate = completedTrades.length > 0 ? (wins.length / completedTrades.length) * 100 : 0;
  
  const avgWin = wins.length > 0 
    ? wins.reduce((sum, t) => sum + (t.pnl || 0), 0) / wins.length 
    : 0;
  
  const avgLoss = losses.length > 0 
    ? Math.abs(losses.reduce((sum, t) => sum + (t.pnl || 0), 0) / losses.length)
    : 0;

  const rrValues = completedTrades.map(t => t.rr_ratio).filter((rr): rr is number => rr !== null && rr !== undefined);
  const avgRR = rrValues.length > 0 
    ? rrValues.reduce((sum, rr) => sum + rr, 0) / rrValues.length 
    : 0;

  const breakevenTrades = completedTrades.filter(t => t.result === 'breakeven');

  return {
    totalTrades: completedTrades.length,
    winRate: winRate.toFixed(1),
    totalPnl,
    avgRR,
    avgWin,
    avgLoss,
    breakevenCount: breakevenTrades.length,
  };
}
