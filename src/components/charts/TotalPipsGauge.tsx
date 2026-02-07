import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface TotalPipsGaugeProps {
  totalPips: number;
}

export const TotalPipsGauge = ({ totalPips }: TotalPipsGaugeProps) => {
  const data = [
    { value: 85 },
    { value: 15 },
  ];

  return (
    <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm flex flex-col items-center justify-center">
      <div className="relative w-[220px] h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={80}
              outerRadius={100}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              strokeWidth={0}
            >
              <Cell fill="hsl(142 71% 45%)" />
              <Cell fill="hsl(var(--muted)/0.1)" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold text-foreground">{totalPips.toFixed(0)}</span>
          <span className="text-xs text-muted-foreground mt-1">Total Accumulated Pips</span>
        </div>
      </div>
    </Card>
  );
};
