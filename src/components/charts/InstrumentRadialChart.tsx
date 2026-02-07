import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface InstrumentRadialProps {
  trades: Trade[];
  title: string;
  metricType: "execution" | "win" | "loss" | "miss";
  color: string;
}

export const InstrumentRadialChart = ({ trades, title, metricType, color }: InstrumentRadialProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  // Per-instrument stats
  const instrumentStats = closedTrades.reduce((acc, trade) => {
    const inst = trade.instrument;
    if (!acc[inst]) acc[inst] = { wins: 0, losses: 0, graded: 0, total: 0 };
    acc[inst].total++;
    const m = calculateTradeMetrics(trade);
    if (m.isWin) acc[inst].wins++;
    else acc[inst].losses++;
    if (trade.trade_grade) acc[inst].graded++;
    return acc;
  }, {} as Record<string, { wins: number; losses: number; graded: number; total: number }>);

  // Overall metric
  let overallValue = 0;
  const totalTrades = closedTrades.length;
  if (totalTrades > 0) {
    switch (metricType) {
      case "win":
        overallValue = (closedTrades.filter(t => calculateTradeMetrics(t).isWin).length / totalTrades) * 100;
        break;
      case "loss":
        overallValue = (closedTrades.filter(t => !calculateTradeMetrics(t).isWin).length / totalTrades) * 100;
        break;
      case "execution":
        overallValue = (closedTrades.filter(t => t.trade_grade).length / totalTrades) * 100;
        break;
      case "miss":
        overallValue = (closedTrades.filter(t => !t.trade_grade).length / totalTrades) * 100;
        break;
    }
  }

  // Ring segments by instrument
  const segmentData = Object.entries(instrumentStats)
    .map(([name, stats]) => {
      let value = 0;
      switch (metricType) {
        case "win": value = stats.total > 0 ? (stats.wins / stats.total) * 100 : 0; break;
        case "loss": value = stats.total > 0 ? (stats.losses / stats.total) * 100 : 0; break;
        case "execution": value = stats.total > 0 ? (stats.graded / stats.total) * 100 : 0; break;
        case "miss": value = stats.total > 0 ? ((stats.total - stats.graded) / stats.total) * 100 : 0; break;
      }
      return { name, value: Math.max(value, 1), rate: value, count: stats.total };
    })
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 10);

  const colors = [
    color,
    `${color}cc`,
    `${color}99`,
    `${color}77`,
    `${color}55`,
    `${color}44`,
    `${color}33`,
    `${color}28`,
    `${color}20`,
    `${color}18`,
  ];

  const gaugeData = [
    { value: overallValue },
    { value: 100 - overallValue },
  ];

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
      <div className="flex flex-col items-center">
        <div className="relative w-[200px] h-[200px]">
          {/* Outer ring - instrument segments */}
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={segmentData}
                cx="50%"
                cy="50%"
                innerRadius={72}
                outerRadius={90}
                startAngle={90}
                endAngle={-270}
                dataKey="value"
                strokeWidth={1}
                stroke="hsl(var(--background))"
              >
                {segmentData.map((_, i) => (
                  <Cell key={i} fill={colors[i % colors.length]} />
                ))}
              </Pie>
              {/* Inner gauge */}
              <Pie
                data={gaugeData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={68}
                startAngle={90}
                endAngle={-270}
                dataKey="value"
                strokeWidth={0}
              >
                <Cell fill={color} />
                <Cell fill="hsl(var(--muted)/0.15)" />
              </Pie>
              <Tooltip
                content={({ payload }) => {
                  if (!payload?.[0]) return null;
                  const d = payload[0].payload;
                  if (!d.name) return null;
                  return (
                    <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
                      <p className="font-medium">{d.name}</p>
                      <p>{d.rate?.toFixed(0)}% ({d.count} trades)</p>
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-foreground">{overallValue.toFixed(0)}%</span>
            <span className="text-[10px] text-muted-foreground mt-0.5">{title}</span>
          </div>
        </div>
        {/* Legend */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-3 text-[10px]">
          {segmentData.slice(0, 8).map((item, i) => (
            <div key={item.name} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-sm flex-shrink-0" style={{ backgroundColor: colors[i] }} />
              <span className="text-muted-foreground truncate">{item.name}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
