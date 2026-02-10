import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface RateBySetupProps {
  trades: Trade[];
  mode: "execution" | "win" | "loss";
}

const TITLES: Record<string, string> = {
  execution: "Execution Rate by Setup",
  win: "Win Rate by Setup",
  loss: "Losing Rate by Setup",
};

const COLORS: Record<string, string> = {
  execution: "hsl(200 100% 60%)",
  win: "hsl(142 71% 45%)",
  loss: "hsl(0 84% 60%)",
};

export const RateBySetup = ({ trades, mode }: RateBySetupProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  const setupStats = closedTrades.reduce((acc, trade) => {
    const setup = trade.strategy_tag || "No Setup";
    if (!acc[setup]) acc[setup] = { wins: 0, losses: 0, graded: 0, total: 0 };
    acc[setup].total++;
    const m = calculateTradeMetrics(trade);
    if (m.isWin) acc[setup].wins++;
    else acc[setup].losses++;
    if (trade.trade_grade) acc[setup].graded++;
    return acc;
  }, {} as Record<string, { wins: number; losses: number; graded: number; total: number }>);

  const data = Object.entries(setupStats)
    .map(([name, s]) => {
      let rate = 0;
      if (mode === "execution") rate = s.total > 0 ? Math.round((s.graded / s.total) * 100) : 0;
      else if (mode === "win") rate = s.total > 0 ? Math.round((s.wins / s.total) * 100) : 0;
      else rate = s.total > 0 ? Math.round((s.losses / s.total) * 100) : 0;
      return { name: name.length > 12 ? name.slice(0, 12) + "…" : name, rate };
    })
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 8);

  const baseColor = COLORS[mode];

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <h3 className="text-sm font-semibold text-foreground mb-4">{TITLES[mode]}</h3>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 10, left: -10, bottom: 50 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={9} angle={-45} textAnchor="end" tickLine={false} />
            <YAxis stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.5rem", fontSize: "12px" }}
              formatter={(value: number) => [`${value}%`, TITLES[mode]]}
            />
            <Bar dataKey="rate" radius={[3, 3, 0, 0]} maxBarSize={32}>
              <LabelList dataKey="rate" position="top" fontSize={10} fill="hsl(var(--muted-foreground))" formatter={(v: number) => `${v}%`} />
              {data.map((_, i) => (
                <Cell key={i} fill={baseColor} opacity={1 - i * 0.06} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
