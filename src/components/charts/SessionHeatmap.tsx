import { Card } from "@/components/ui/card";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface SessionHeatmapProps {
  trades: Trade[];
}

export const SessionHeatmap = ({ trades }: SessionHeatmapProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null && t.entry_time);

  // Calculate performance by hour
  const hourlyPerformance = closedTrades.reduce((acc, trade) => {
    if (!trade.entry_time) return acc;
    
    const hour = parseInt(trade.entry_time.split(':')[0]);
    const metrics = calculateTradeMetrics(trade);
    
    if (!acc[hour]) {
      acc[hour] = { pnl: 0, count: 0 };
    }
    acc[hour].pnl += metrics.pnlNet;
    acc[hour].count += 1;
    return acc;
  }, {} as Record<number, { pnl: number; count: number }>);

  const hours = Array.from({ length: 24 }, (_, i) => i);
  
  const maxPnl = Math.max(...Object.values(hourlyPerformance).map(d => Math.abs(d.pnl)), 1);

  const getColor = (pnl: number) => {
    if (pnl === 0) return 'bg-muted';
    const intensity = Math.min(Math.abs(pnl) / maxPnl, 1);
    if (pnl > 0) {
      return `bg-success`;
    } else {
      return `bg-destructive`;
    }
  };

  const getOpacity = (pnl: number) => {
    if (pnl === 0) return 0.2;
    const intensity = Math.min(Math.abs(pnl) / maxPnl, 1);
    return 0.2 + (intensity * 0.8);
  };

  return (
    <Card className="p-6 border-border">
      <h3 className="text-lg font-semibold mb-4">Performance by Hour</h3>
      <div className="grid grid-cols-6 gap-2">
        {hours.map(hour => {
          const data = hourlyPerformance[hour];
          const pnl = data?.pnl || 0;
          const count = data?.count || 0;
          
          return (
            <div
              key={hour}
              className={`aspect-square rounded flex flex-col items-center justify-center text-xs ${getColor(pnl)}`}
              style={{ opacity: getOpacity(pnl) }}
              title={`${hour}:00 - ${count} trades - $${pnl.toFixed(2)}`}
            >
              <div className="font-medium">{hour}:00</div>
              {count > 0 && <div className="text-[10px]">{count}</div>}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-destructive rounded opacity-80"></div>
          <span>Loss</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-muted rounded opacity-20"></div>
          <span>No trades</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-success rounded opacity-80"></div>
          <span>Profit</span>
        </div>
      </div>
    </Card>
  );
};
