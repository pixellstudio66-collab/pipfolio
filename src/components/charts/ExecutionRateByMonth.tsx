import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { format, parseISO } from "date-fns";

interface ExecutionRateByMonthProps {
  trades: Trade[];
}

export const ExecutionRateByMonth = ({ trades }: ExecutionRateByMonthProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  const monthlyStats = closedTrades.reduce((acc, trade) => {
    const month = format(parseISO(trade.entry_date), "MMM''yy");
    if (!acc[month]) acc[month] = { graded: 0, total: 0 };
    acc[month].total++;
    if (trade.trade_grade) acc[month].graded++;
    return acc;
  }, {} as Record<string, { graded: number; total: number }>);

  const data = Object.entries(monthlyStats).map(([name, stats]) => ({
    name,
    rate: stats.total > 0 ? Math.round((stats.graded / stats.total) * 100) : 0,
  }));

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <h3 className="text-sm font-semibold text-foreground mb-4">Execution Rate by Month</h3>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 10, left: -10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={9} angle={-45} textAnchor="end" tickLine={false} />
            <YAxis stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.5rem', fontSize: '12px' }}
              formatter={(value: number) => [`${value}%`, 'Execution Rate']}
            />
            <Bar dataKey="rate" radius={[3, 3, 0, 0]} maxBarSize={28}>
              <LabelList dataKey="rate" position="top" fontSize={9} fill="hsl(var(--muted-foreground))" formatter={(v: number) => `${v}%`} />
              {data.map((entry, index) => (
                <Cell key={index} fill={entry.rate >= 70 ? 'hsl(210 100% 60%)' : entry.rate >= 50 ? 'hsl(210 100% 60% / 0.6)' : 'hsl(var(--muted-foreground)/0.3)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
