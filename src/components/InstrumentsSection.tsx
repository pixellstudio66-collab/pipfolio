import { Card } from "@/components/ui/card";
import { BacktestTrade } from "@/hooks/useBacktestTrades";
import { TrendingUp, TrendingDown, Target, BarChart3 } from "lucide-react";

interface InstrumentsSectionProps {
  trades: BacktestTrade[];
}

export const InstrumentsSection = ({ trades }: InstrumentsSectionProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  // Group trades by instrument
  const instrumentsData = closedTrades.reduce((acc, trade) => {
    const symbol = trade.symbol;
    
    if (!acc[symbol]) {
      acc[symbol] = {
        symbol,
        trades: [],
        totalPnl: 0,
        wins: 0,
        losses: 0,
        breakevens: 0,
      };
    }

    acc[symbol].trades.push(trade);
    acc[symbol].totalPnl += trade.pnl || 0;
    
    if (trade.result === 'win') acc[symbol].wins += 1;
    else if (trade.result === 'loss') acc[symbol].losses += 1;
    else if (trade.result === 'breakeven') acc[symbol].breakevens += 1;

    return acc;
  }, {} as Record<string, {
    symbol: string;
    trades: BacktestTrade[];
    totalPnl: number;
    wins: number;
    losses: number;
    breakevens: number;
  }>);

  const instruments = Object.values(instrumentsData).sort((a, b) => b.totalPnl - a.totalPnl);

  if (instruments.length === 0) {
    return null;
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <BarChart3 className="w-5 h-5" />
        Performance by Instrument
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {instruments.map((instrument) => {
          const totalTrades = instrument.trades.length;
          const winRate = totalTrades > 0 ? (instrument.wins / totalTrades) * 100 : 0;
          const avgPnl = totalTrades > 0 ? instrument.totalPnl / totalTrades : 0;
          const rrValues = instrument.trades
            .map(t => t.rr_ratio)
            .filter((rr): rr is number => rr !== null && rr !== undefined);
          const avgRR = rrValues.length > 0 
            ? rrValues.reduce((sum, rr) => sum + rr, 0) / rrValues.length 
            : 0;

          return (
            <Card key={instrument.symbol} className="p-4 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-lg">{instrument.symbol}</h4>
                <div className={`text-sm font-semibold px-2 py-1 rounded ${
                  instrument.totalPnl > 0 
                    ? 'bg-success/20 text-success' 
                    : instrument.totalPnl < 0 
                    ? 'bg-destructive/20 text-destructive' 
                    : 'bg-muted'
                }`}>
                  ${instrument.totalPnl.toFixed(2)}
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Target className="w-3 h-3" />
                    Total Trades
                  </span>
                  <span className="font-semibold">{totalTrades}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    Win Rate
                  </span>
                  <span className={`font-semibold ${winRate >= 50 ? 'text-success' : 'text-destructive'}`}>
                    {winRate.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Avg P&L</span>
                  <span className={`font-semibold ${avgPnl > 0 ? 'text-success' : avgPnl < 0 ? 'text-destructive' : ''}`}>
                    ${avgPnl.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Avg R:R</span>
                  <span className="font-semibold">{avgRR.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-success" />
                    <span className="text-success font-medium">{instrument.wins}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <TrendingDown className="w-3 h-3 text-destructive" />
                    <span className="text-destructive font-medium">{instrument.losses}</span>
                  </div>
                  {instrument.breakevens > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground font-medium">BE: {instrument.breakevens}</span>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </Card>
  );
};
