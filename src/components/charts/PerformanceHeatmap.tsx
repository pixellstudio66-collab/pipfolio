import { Card } from "@/components/ui/card";
import { BacktestTrade } from "@/hooks/useBacktestTrades";
import { format, eachDayOfInterval, startOfMonth, endOfMonth, isSameDay, getDay, startOfWeek, addDays } from "date-fns";

interface PerformanceHeatmapProps {
  trades: BacktestTrade[];
}

export const PerformanceHeatmap = ({ trades }: PerformanceHeatmapProps) => {
  if (!trades || trades.length === 0) return null;

  const closedTrades = trades.filter(t => t.exit_price !== null && t.pnl !== null);
  if (closedTrades.length === 0) return null;

  // Get date range
  const tradeDates = closedTrades.map(t => new Date(t.trade_date));
  const minDate = new Date(Math.min(...tradeDates.map(d => d.getTime())));
  const maxDate = new Date(Math.max(...tradeDates.map(d => d.getTime())));

  // Get all months in range
  const months: Date[] = [];
  let currentMonth = startOfMonth(minDate);
  const lastMonth = startOfMonth(maxDate);
  
  while (currentMonth <= lastMonth) {
    months.push(currentMonth);
    currentMonth = addDays(endOfMonth(currentMonth), 1);
  }

  // Calculate daily P&L
  const dailyPnl = closedTrades.reduce((acc, trade) => {
    const dateKey = format(new Date(trade.trade_date), 'yyyy-MM-dd');
    if (!acc[dateKey]) {
      acc[dateKey] = { pnl: 0, count: 0 };
    }
    acc[dateKey].pnl += trade.pnl || 0;
    acc[dateKey].count += 1;
    return acc;
  }, {} as Record<string, { pnl: number; count: number }>);

  const maxAbsPnl = Math.max(...Object.values(dailyPnl).map(d => Math.abs(d.pnl)), 1);

  const getColor = (pnl: number) => {
    if (pnl === 0) return 'bg-muted';
    return pnl > 0 ? 'bg-success' : 'bg-destructive';
  };

  const getOpacity = (pnl: number) => {
    if (pnl === 0) return 0.1;
    const intensity = Math.min(Math.abs(pnl) / maxAbsPnl, 1);
    return 0.2 + (intensity * 0.8);
  };

  return (
    <Card className="p-6 border-border">
      <h3 className="text-lg font-semibold mb-4">Performance Calendar</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Daily profit/loss heatmap across the backtest period
      </p>
      
      <div className="space-y-6">
        {months.map(month => {
          const monthStart = startOfMonth(month);
          const monthEnd = endOfMonth(month);
          const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
          
          // Get the day of week for the first day (0 = Sunday)
          const firstDayOfWeek = getDay(monthStart);
          
          // Create padding for days before the month starts
          const paddingDays = Array(firstDayOfWeek).fill(null);
          
          return (
            <div key={month.toISOString()}>
              <h4 className="text-sm font-medium mb-2">{format(month, 'MMMM yyyy')}</h4>
              <div className="grid grid-cols-7 gap-1">
                {/* Weekday headers */}
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-xs text-center text-muted-foreground font-medium p-1">
                    {day}
                  </div>
                ))}
                
                {/* Padding days */}
                {paddingDays.map((_, idx) => (
                  <div key={`pad-${idx}`} className="aspect-square" />
                ))}
                
                {/* Calendar days */}
                {days.map(day => {
                  const dateKey = format(day, 'yyyy-MM-dd');
                  const data = dailyPnl[dateKey];
                  const pnl = data?.pnl || 0;
                  const count = data?.count || 0;
                  
                  return (
                    <div
                      key={dateKey}
                      className={`aspect-square rounded flex items-center justify-center text-xs border border-border ${
                        count > 0 ? getColor(pnl) : 'bg-background'
                      }`}
                      style={{ opacity: count > 0 ? getOpacity(pnl) : 0.3 }}
                      title={
                        count > 0
                          ? `${format(day, 'MMM d')} - ${count} trade${count > 1 ? 's' : ''} - $${pnl.toFixed(2)}`
                          : format(day, 'MMM d')
                      }
                    >
                      <span className={count > 0 ? 'font-medium' : 'text-muted-foreground'}>
                        {format(day, 'd')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="mt-6 flex items-center justify-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-destructive rounded opacity-80" />
          <span>Loss</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-background border border-border rounded opacity-30" />
          <span>No trades</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-success rounded opacity-80" />
          <span>Profit</span>
        </div>
      </div>
    </Card>
  );
};
