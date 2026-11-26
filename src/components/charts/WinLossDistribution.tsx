import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface WinLossDistributionProps {
  trades: Trade[];
}

export const WinLossDistribution = ({ trades }: WinLossDistributionProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);
  
  // Create bins for PnL distribution
  const bins = [
    { label: '< -500', min: -Infinity, max: -500, count: 0 },
    { label: '-500 to -250', min: -500, max: -250, count: 0 },
    { label: '-250 to -100', min: -250, max: -100, count: 0 },
    { label: '-100 to 0', min: -100, max: 0, count: 0 },
    { label: '0 to 100', min: 0, max: 100, count: 0 },
    { label: '100 to 250', min: 100, max: 250, count: 0 },
    { label: '250 to 500', min: 250, max: 500, count: 0 },
    { label: '> 500', min: 500, max: Infinity, count: 0 },
  ];

  closedTrades.forEach(trade => {
    const metrics = calculateTradeMetrics(trade);
    const pnl = metrics.pnlNet;
    
    for (const bin of bins) {
      if (pnl >= bin.min && pnl < bin.max) {
        bin.count++;
        break;
      }
    }
  });

  const data = bins.filter(bin => bin.count > 0);

  return (
    <Card className="p-6 border-border">
      <h3 className="text-lg font-semibold mb-4">Win/Loss Distribution</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="label" 
              stroke="hsl(var(--muted-foreground))"
              fontSize={10}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              label={{ value: 'Trades', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip cursor={{ fill: 'hsl(var(--primary) / 0.08)' }} formatter={(v: number) => [`${v} trade${v === 1 ? '' : 's'}`, 'Trades']} 
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
              }}
            />
            <Bar dataKey="count" maxBarSize={64} radius={[6, 6, 0, 0]}>
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.max <= 0 ? 'hsl(var(--destructive))' : 'hsl(var(--success))'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
