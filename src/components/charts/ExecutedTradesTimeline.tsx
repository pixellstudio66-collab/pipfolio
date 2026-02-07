import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { format, parseISO, startOfWeek } from "date-fns";

interface ExecutedTradesTimelineProps {
  trades: Trade[];
}

export const ExecutedTradesTimeline = ({ trades }: ExecutedTradesTimelineProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  // Group by week
  const weeklyData = closedTrades.reduce((acc, trade) => {
    const weekStart = format(startOfWeek(parseISO(trade.entry_date)), "MMM d");
    if (!acc[weekStart]) acc[weekStart] = { executed: 0, wins: 0 };
    acc[weekStart].executed++;
    const pnl = trade.exit_price! - trade.entry_price;
    const isWin = trade.position_type === 'short' ? pnl < 0 : pnl > 0;
    if (isWin) acc[weekStart].wins++;
    return acc;
  }, {} as Record<string, { executed: number; wins: number }>);

  const data = Object.entries(weeklyData).map(([name, stats]) => ({
    name,
    executed: stats.executed,
    wins: stats.wins,
  }));

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Executed Trades per Week</h3>
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" />
            <XAxis
              dataKey="name"
              stroke="hsl(var(--muted-foreground)/0.5)"
              fontSize={9}
              angle={-45}
              textAnchor="end"
              tickLine={false}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground)/0.5)"
              fontSize={10}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Line
              type="monotone"
              dataKey="executed"
              stroke="hsl(210 100% 60%)"
              strokeWidth={2}
              dot={{ r: 2 }}
              name="Executed"
            />
            <Line
              type="monotone"
              dataKey="wins"
              stroke="hsl(45 93% 47%)"
              strokeWidth={2}
              dot={{ r: 2 }}
              name="Wins"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
