import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface EquityCurveData {
  date: string;
  balance: number;
  pnl: number;
}

interface EquityCurveChartProps {
  data: EquityCurveData[];
}

export const EquityCurveChart = ({ data }: EquityCurveChartProps) => {
  return (
    <Card className="p-6 border-border">
      <h3 className="text-lg font-semibold mb-4">Equity Curve</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="date" 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={(v) => `$${Number(v).toLocaleString()}`}
            />
            <Tooltip formatter={(v: number) => [`$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, 'Balance']} 
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
              }}
            />
            <Line 
              type="monotone" 
              dataKey="balance" 
              stroke="hsl(var(--primary))" 
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
              name="Balance"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
