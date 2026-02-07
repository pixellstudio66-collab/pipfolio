import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { format, parseISO } from "date-fns";

interface TradesPerMonthProps {
  trades: Trade[];
}

export const TradesPerMonth = ({ trades }: TradesPerMonthProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  const monthlyCount = closedTrades.reduce((acc, trade) => {
    const month = format(parseISO(trade.entry_date), "MMM''yy");
    acc[month] = (acc[month] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const data = Object.entries(monthlyCount).map(([name, count]) => ({ name, count }));

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Trades per Month</h3>
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 40, left: 60, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" horizontal={false} />
            <XAxis type="number" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickLine={false} />
            <YAxis
              dataKey="name"
              type="category"
              stroke="hsl(var(--muted-foreground)/0.5)"
              fontSize={10}
              tickLine={false}
              width={55}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="count" fill="hsl(var(--primary)/0.7)" radius={[0, 4, 4, 0]} maxBarSize={18}>
              <LabelList dataKey="count" position="right" fontSize={10} fill="hsl(var(--muted-foreground))" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
