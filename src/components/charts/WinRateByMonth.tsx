import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { format, parseISO } from "date-fns";

interface WinRateByMonthProps {
  trades: Trade[];
}

export const WinRateByMonth = ({ trades }: WinRateByMonthProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  const monthlyStats = closedTrades.reduce((acc, trade) => {
    const month = format(parseISO(trade.entry_date), "MMM''yy");
    if (!acc[month]) acc[month] = { wins: 0, total: 0 };
    const m = calculateTradeMetrics(trade);
    acc[month].total++;
    if (m.isWin) acc[month].wins++;
    return acc;
  }, {} as Record<string, { wins: number; total: number }>);

  const data = Object.entries(monthlyStats).map(([name, stats]) => ({
    name,
    winRate: stats.total > 0 ? Math.round((stats.wins / stats.total) * 100) : 0,
  }));

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Win Rate by Month</h3>
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 10, left: -10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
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
              tickFormatter={(v) => `${v}%`}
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
              formatter={(value: number) => [`${value}%`, 'Win Rate']}
            />
            <Bar dataKey="winRate" radius={[3, 3, 0, 0]} maxBarSize={28}>
              <LabelList dataKey="winRate" position="top" fontSize={9} fill="hsl(var(--muted-foreground))" formatter={(v: number) => `${v}%`} />
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.winRate >= 60 ? 'hsl(var(--success))' : entry.winRate >= 40 ? 'hsl(var(--success)/0.5)' : 'hsl(var(--destructive)/0.6)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
