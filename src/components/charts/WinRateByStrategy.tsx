import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface WinRateByStrategyProps {
  trades: Trade[];
  title?: string;
  showLossRate?: boolean;
}

export const WinRateByStrategy = ({ trades, title = "Win Rate by Strategy", showLossRate = false }: WinRateByStrategyProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  const strategyStats = closedTrades.reduce((acc, trade) => {
    const strategy = trade.strategy_tag || 'No Strategy';
    if (!acc[strategy]) acc[strategy] = { wins: 0, losses: 0, total: 0 };
    const m = calculateTradeMetrics(trade);
    acc[strategy].total++;
    if (m.isWin) acc[strategy].wins++;
    else acc[strategy].losses++;
    return acc;
  }, {} as Record<string, { wins: number; losses: number; total: number }>);

  const data = Object.entries(strategyStats)
    .map(([name, stats]) => ({
      name: name.length > 15 ? name.slice(0, 15) + '…' : name,
      rate: showLossRate
        ? Math.round((stats.losses / stats.total) * 100)
        : Math.round((stats.wins / stats.total) * 100),
    }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 10);

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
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
              formatter={(value: number) => [`${value}%`, showLossRate ? 'Loss Rate' : 'Win Rate']}
            />
            <Bar dataKey="rate" radius={[3, 3, 0, 0]} maxBarSize={28}>
              <LabelList dataKey="rate" position="top" fontSize={9} fill="hsl(var(--muted-foreground))" formatter={(v: number) => `${v}%`} />
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={showLossRate
                    ? `hsl(0 ${40 + (entry.rate / 100) * 40}% ${50 + (index * 2)}%)`
                    : entry.rate >= 60 ? 'hsl(var(--success))' : 'hsl(var(--muted-foreground)/0.4)'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
