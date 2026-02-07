import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";

interface CumulativeTradesChartProps {
  trades: Trade[];
}

export const CumulativeTradesChart = ({ trades }: CumulativeTradesChartProps) => {
  const closedTrades = trades
    .filter(t => t.exit_price !== null)
    .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime());

  const data = closedTrades.map((_, i) => ({
    tradeNum: i + 1,
    cumulative: i + 1,
  }));

  // Sample every Nth point for labels
  const step = Math.max(1, Math.floor(data.length / 10));
  const sampledData = data.filter((_, i) => i % step === 0 || i === data.length - 1);

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <h3 className="text-sm font-semibold text-foreground mb-4">Cumulative Trades</h3>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 20, right: 20, left: -10, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" />
            <XAxis
              dataKey="tradeNum"
              stroke="hsl(var(--muted-foreground)/0.5)"
              fontSize={10}
              tickLine={false}
              label={{ value: 'Total Number of Trades', position: 'insideBottom', offset: -5, fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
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
            <Line
              type="monotone"
              dataKey="cumulative"
              stroke="hsl(142 71% 45%)"
              strokeWidth={2}
              dot={{ r: 2, fill: 'hsl(142 71% 45%)' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
