import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface RadialGaugeChartProps {
  value: number;
  label: string;
  color?: string;
  size?: number;
}

export const RadialGaugeChart = ({ value, label, color = "hsl(var(--success))", size = 180 }: RadialGaugeChartProps) => {
  const data = [
    { value: value },
    { value: 100 - value },
  ];

  return (
    <div className="flex flex-col items-center">
      <div style={{ width: size, height: size }} className="relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={size * 0.35}
              outerRadius={size * 0.45}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              strokeWidth={0}
            >
              <Cell fill={color} />
              <Cell fill="hsl(var(--muted)/0.2)" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-foreground">{value.toFixed(0)}%</span>
          <span className="text-[10px] text-muted-foreground mt-0.5">{label}</span>
        </div>
      </div>
    </div>
  );
};
