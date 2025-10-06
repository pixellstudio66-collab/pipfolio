import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

interface PerformanceBreakdownProps {
  trades: Trade[];
}

export const PerformanceBreakdown = ({ trades }: PerformanceBreakdownProps) => {
  const closedTrades = trades.filter(t => t.exit_price !== null);

  // Performance by Strategy
  const strategyPerformance = closedTrades.reduce((acc, trade) => {
    const strategy = trade.strategy_tag || 'No Strategy';
    const metrics = calculateTradeMetrics(trade);
    
    if (!acc[strategy]) {
      acc[strategy] = { pnl: 0, count: 0 };
    }
    acc[strategy].pnl += metrics.pnlNet;
    acc[strategy].count += 1;
    return acc;
  }, {} as Record<string, { pnl: number; count: number }>);

  const strategyData = Object.entries(strategyPerformance).map(([name, data]) => ({
    name,
    pnl: data.pnl,
    avgPnl: data.pnl / data.count,
  }));

  // Performance by Session
  const sessionPerformance = closedTrades.reduce((acc, trade) => {
    const session = trade.session_tag || 'other';
    const metrics = calculateTradeMetrics(trade);
    
    if (!acc[session]) {
      acc[session] = { pnl: 0, count: 0 };
    }
    acc[session].pnl += metrics.pnlNet;
    acc[session].count += 1;
    return acc;
  }, {} as Record<string, { pnl: number; count: number }>);

  const sessionData = Object.entries(sessionPerformance).map(([name, data]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    pnl: data.pnl,
    trades: data.count,
  }));

  // Performance by Instrument
  const instrumentPerformance = closedTrades.reduce((acc, trade) => {
    const instrument = trade.instrument;
    const metrics = calculateTradeMetrics(trade);
    
    if (!acc[instrument]) {
      acc[instrument] = { pnl: 0, count: 0 };
    }
    acc[instrument].pnl += metrics.pnlNet;
    acc[instrument].count += 1;
    return acc;
  }, {} as Record<string, { pnl: number; count: number }>);

  const instrumentData = Object.entries(instrumentPerformance)
    .map(([name, data]) => ({
      name,
      pnl: data.pnl,
    }))
    .sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl))
    .slice(0, 10);

  // Performance by Position Type
  const positionData = [
    {
      name: 'Long',
      pnl: closedTrades
        .filter(t => t.position_type === 'long')
        .reduce((sum, t) => sum + calculateTradeMetrics(t).pnlNet, 0),
    },
    {
      name: 'Short',
      pnl: closedTrades
        .filter(t => t.position_type === 'short')
        .reduce((sum, t) => sum + calculateTradeMetrics(t).pnlNet, 0),
    },
  ].filter(d => d.pnl !== 0);

  const CustomBarChart = ({ data, dataKey }: { data: any[]; dataKey: string }) => (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis 
          dataKey="name" 
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
        />
        <YAxis 
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
        />
        <Tooltip 
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            borderRadius: '0.5rem',
          }}
        />
        <Bar dataKey={dataKey} radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={entry[dataKey] >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );

  return (
    <Card className="p-6 border-border">
      <h3 className="text-lg font-semibold mb-4">Performance Breakdown</h3>
      <Tabs defaultValue="strategy" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="strategy">Strategy</TabsTrigger>
          <TabsTrigger value="session">Session</TabsTrigger>
          <TabsTrigger value="instrument">Instrument</TabsTrigger>
          <TabsTrigger value="position">Position</TabsTrigger>
        </TabsList>
        
        <TabsContent value="strategy" className="h-[300px] mt-4">
          <CustomBarChart data={strategyData} dataKey="pnl" />
        </TabsContent>
        
        <TabsContent value="session" className="h-[300px] mt-4">
          <CustomBarChart data={sessionData} dataKey="pnl" />
        </TabsContent>
        
        <TabsContent value="instrument" className="h-[300px] mt-4">
          <CustomBarChart data={instrumentData} dataKey="pnl" />
        </TabsContent>
        
        <TabsContent value="position" className="h-[300px] mt-4">
          <CustomBarChart data={positionData} dataKey="pnl" />
        </TabsContent>
      </Tabs>
    </Card>
  );
};
