import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface WinRateByInstrumentProps {
  trades: Trade[];
  showLossRate?: boolean;
  title?: string;
}

export const WinRateByInstrument = ({ trades, showLossRate = false, title }: WinRateByInstrumentProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  const instrumentStats = closedTrades.reduce((acc, trade) => {
    const inst = trade.instrument;
    if (!acc[inst]) acc[inst] = { wins: 0, losses: 0, total: 0 };
    acc[inst].total++;
    if (calculateTradeMetrics(trade).isWin) acc[inst].wins++;
    else acc[inst].losses++;
    return acc;
  }, {} as Record<string, { wins: number; losses: number; total: number }>);

  const data = Object.entries(instrumentStats)
    .map(([name, stats]) => ({
      name: name.length > 12 ? name.slice(0, 12) + '…' : name,
      rate: showLossRate
        ? Math.round((stats.losses / stats.total) * 100)
        : Math.round((stats.wins / stats.total) * 100),
    }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 15);

  const displayTitle = title || (showLossRate ? "Losing Rate by Instrument" : "Win Rate by Instrument");

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <h3 className="text-sm font-semibold text-foreground mb-4">{displayTitle}</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 10, left: -10, bottom: 50 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={9} angle={-45} textAnchor="end" tickLine={false} />
            <YAxis stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.5rem', fontSize: '12px' }}
              formatter={(value: number) => [`${value}%`, showLossRate ? 'Loss Rate' : 'Win Rate']}
            />
            <Bar dataKey="rate" radius={[3, 3, 0, 0]} maxBarSize={24}>
              <LabelList dataKey="rate" position="top" fontSize={9} fill="hsl(var(--muted-foreground))" formatter={(v: number) => `${v}%`} />
              {data.map((entry, index) => (
                <Cell
                  key={index}
                  fill={showLossRate
                    ? `hsl(0 ${50 + Math.min(entry.rate, 50)}% ${55 + index}%)`
                    : entry.rate >= 70 ? 'hsl(var(--muted-foreground)/0.8)' : entry.rate >= 50 ? 'hsl(var(--muted-foreground)/0.5)' : 'hsl(var(--muted-foreground)/0.3)'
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
