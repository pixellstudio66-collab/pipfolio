import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface RateByConfluenceProps {
  trades: Trade[];
  showLossRate?: boolean;
}

export const RateByConfluence = ({ trades, showLossRate = false }: RateByConfluenceProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  // Use market_condition + emotion_tag + session_tag as confluence factors
  const confluenceStats: Record<string, { wins: number; losses: number; total: number }> = {};

  closedTrades.forEach((trade) => {
    const m = calculateTradeMetrics(trade);
    const factors: string[] = [];

    if (trade.market_condition) factors.push(trade.market_condition.charAt(0).toUpperCase() + trade.market_condition.slice(1));
    if (trade.session_tag) factors.push(trade.session_tag.charAt(0).toUpperCase() + trade.session_tag.slice(1));
    if (trade.emotion_tag) factors.push(trade.emotion_tag.charAt(0).toUpperCase() + trade.emotion_tag.slice(1));
    if (trade.trade_grade) factors.push(`Grade ${trade.trade_grade}`);

    if (factors.length === 0) factors.push("No Confluence");

    factors.forEach((factor) => {
      if (!confluenceStats[factor]) confluenceStats[factor] = { wins: 0, losses: 0, total: 0 };
      confluenceStats[factor].total++;
      if (m.isWin) confluenceStats[factor].wins++;
      else confluenceStats[factor].losses++;
    });
  });

  const data = Object.entries(confluenceStats)
    .filter(([, s]) => s.total >= 2)
    .map(([name, s]) => ({
      name: name.length > 14 ? name.slice(0, 14) + "…" : name,
      rate: showLossRate
        ? Math.round((s.losses / s.total) * 100)
        : Math.round((s.wins / s.total) * 100),
    }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 12);

  const title = showLossRate ? "Losing Rate by Confluence" : "Win Rate by Confluence";
  const color = showLossRate ? "hsl(0 70% 55%)" : "hsl(0 0% 75%)";

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <h3 className="text-sm font-semibold text-foreground mb-4">{title}</h3>
      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 10, left: -10, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={9} angle={-45} textAnchor="end" tickLine={false} />
            <YAxis stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.5rem", fontSize: "12px" }}
              formatter={(value: number) => [`${value}%`, showLossRate ? "Loss Rate" : "Win Rate"]}
            />
            <Bar dataKey="rate" radius={[3, 3, 0, 0]} maxBarSize={28}>
              <LabelList dataKey="rate" position="top" fontSize={9} fill="hsl(var(--muted-foreground))" formatter={(v: number) => `${v}%`} />
              {data.map((entry, i) => (
                <Cell
                  key={i}
                  fill={showLossRate
                    ? `hsl(0 ${50 + (entry.rate / 100) * 30}% ${55 + i * 1.5}%)`
                    : `hsl(0 0% ${85 - (entry.rate / 100) * 30 - i * 2}%)`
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
