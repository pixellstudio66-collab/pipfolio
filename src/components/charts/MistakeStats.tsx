import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell } from "recharts";
import { Trade } from "@/hooks/useTrades";

interface MistakeStatsProps {
  trades: Trade[];
}

export const MistakeStats = ({ trades }: MistakeStatsProps) => {
  // Count emotion tags as "trade management" categories
  const emotionCounts = trades.reduce((acc, trade) => {
    if (trade.emotion_tag) {
      const label = trade.emotion_tag.charAt(0).toUpperCase() + trade.emotion_tag.slice(1);
      acc[label] = (acc[label] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  // Also count market conditions
  trades.forEach(trade => {
    if (trade.market_condition) {
      const label = trade.market_condition.charAt(0).toUpperCase() + trade.market_condition.slice(1);
      emotionCounts[label] = (emotionCounts[label] || 0) + 1;
    }
  });

  const data = Object.entries(emotionCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const colors = [
    'hsl(var(--success))',
    'hsl(var(--success)/0.7)',
    'hsl(var(--primary)/0.7)',
    'hsl(var(--primary)/0.5)',
    'hsl(142 71% 45%)',
    'hsl(45 93% 47%)',
    'hsl(45 93% 47% / 0.7)',
    'hsl(var(--destructive)/0.5)',
    'hsl(var(--destructive)/0.7)',
    'hsl(var(--destructive))',
  ];

  if (data.length === 0) return null;

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Trade Management Stats</h3>
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 40, left: 80, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" horizontal={false} />
            <XAxis type="number" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickLine={false} />
            <YAxis
              dataKey="name"
              type="category"
              stroke="hsl(var(--muted-foreground)/0.5)"
              fontSize={10}
              tickLine={false}
              width={75}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={16}>
              <LabelList dataKey="count" position="right" fontSize={10} fill="hsl(var(--muted-foreground))" />
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
