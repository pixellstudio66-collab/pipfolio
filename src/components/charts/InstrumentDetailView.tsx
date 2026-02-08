import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { INSTRUMENTS, INSTRUMENT_LABELS, type InstrumentCategory } from "@/data/instruments";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList
} from "recharts";
import {
  TrendingUp, TrendingDown, Target, Search, ChevronRight,
  BarChart3, Activity, ArrowUpRight, ArrowDownRight, X
} from "lucide-react";
import { format, parseISO } from "date-fns";

interface InstrumentDetailViewProps {
  trades: Trade[];
}

interface InstrumentStats {
  symbol: string;
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  totalPnl: number;
  avgPnl: number;
  largestWin: number;
  largestLoss: number;
  profitFactor: number;
  avgRR: number;
  longTrades: number;
  shortTrades: number;
  longWinRate: number;
  shortWinRate: number;
  monthlyData: { month: string; pnl: number; trades: number; wins: number }[];
  equityData: { date: string; balance: number; pnl: number }[];
  sessionData: Record<string, { wins: number; losses: number; total: number }>;
  strategyData: Record<string, { wins: number; losses: number; total: number; pnl: number }>;
}

function computeInstrumentStats(trades: Trade[], symbol: string): InstrumentStats {
  const instrTrades = trades
    .filter(t => t.instrument === symbol && t.exit_price !== null)
    .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime());

  const metrics = instrTrades.map(t => ({ trade: t, m: calculateTradeMetrics(t) }));
  const wins = metrics.filter(({ m }) => m.isWin);
  const losses = metrics.filter(({ m }) => !m.isWin);

  const totalWinPnl = wins.reduce((s, { m }) => s + m.pnlNet, 0);
  const totalLossPnl = Math.abs(losses.reduce((s, { m }) => s + m.pnlNet, 0));

  const longTrades = metrics.filter(({ trade }) => trade.position_type === "long");
  const shortTrades = metrics.filter(({ trade }) => trade.position_type === "short");

  const rrValues = metrics.map(({ m }) => m.riskReward).filter((rr): rr is number => rr !== null);

  // Monthly breakdown
  const monthlyMap: Record<string, { pnl: number; trades: number; wins: number }> = {};
  metrics.forEach(({ trade, m }) => {
    const month = format(parseISO(trade.entry_date), "MMM yyyy");
    if (!monthlyMap[month]) monthlyMap[month] = { pnl: 0, trades: 0, wins: 0 };
    monthlyMap[month].pnl += m.pnlNet;
    monthlyMap[month].trades += 1;
    if (m.isWin) monthlyMap[month].wins += 1;
  });

  // Equity curve
  let balance = 0;
  const equityData = metrics.map(({ trade, m }) => {
    balance += m.pnlNet;
    return { date: trade.entry_date, balance, pnl: m.pnlNet };
  });

  // Session breakdown
  const sessionData: Record<string, { wins: number; losses: number; total: number }> = {};
  metrics.forEach(({ trade, m }) => {
    const session = trade.session_tag || "other";
    if (!sessionData[session]) sessionData[session] = { wins: 0, losses: 0, total: 0 };
    sessionData[session].total += 1;
    if (m.isWin) sessionData[session].wins += 1;
    else sessionData[session].losses += 1;
  });

  // Strategy breakdown
  const strategyData: Record<string, { wins: number; losses: number; total: number; pnl: number }> = {};
  metrics.forEach(({ trade, m }) => {
    const strat = trade.strategy_tag || "No Strategy";
    if (!strategyData[strat]) strategyData[strat] = { wins: 0, losses: 0, total: 0, pnl: 0 };
    strategyData[strat].total += 1;
    strategyData[strat].pnl += m.pnlNet;
    if (m.isWin) strategyData[strat].wins += 1;
    else strategyData[strat].losses += 1;
  });

  return {
    symbol,
    totalTrades: instrTrades.length,
    wins: wins.length,
    losses: losses.length,
    winRate: instrTrades.length > 0 ? (wins.length / instrTrades.length) * 100 : 0,
    totalPnl: totalWinPnl - totalLossPnl,
    avgPnl: instrTrades.length > 0 ? (totalWinPnl - totalLossPnl) / instrTrades.length : 0,
    largestWin: wins.length > 0 ? Math.max(...wins.map(({ m }) => m.pnlNet)) : 0,
    largestLoss: losses.length > 0 ? Math.min(...losses.map(({ m }) => m.pnlNet)) : 0,
    profitFactor: totalLossPnl > 0 ? totalWinPnl / totalLossPnl : totalWinPnl > 0 ? Infinity : 0,
    avgRR: rrValues.length > 0 ? rrValues.reduce((s, r) => s + r, 0) / rrValues.length : 0,
    longTrades: longTrades.length,
    shortTrades: shortTrades.length,
    longWinRate: longTrades.length > 0 ? (longTrades.filter(({ m }) => m.isWin).length / longTrades.length) * 100 : 0,
    shortWinRate: shortTrades.length > 0 ? (shortTrades.filter(({ m }) => m.isWin).length / shortTrades.length) * 100 : 0,
    monthlyData: Object.entries(monthlyMap).map(([month, d]) => ({ month, ...d })),
    equityData,
    sessionData,
    strategyData,
  };
}

export const InstrumentDetailView = ({ trades }: InstrumentDetailViewProps) => {
  const [selectedInstrument, setSelectedInstrument] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<InstrumentCategory | "all" | "traded">("traded");

  const closedTrades = trades.filter(t => t.exit_price !== null);

  // Get all traded instruments with basic stats
  const tradedInstruments = useMemo(() => {
    const map: Record<string, { count: number; pnl: number; wins: number }> = {};
    closedTrades.forEach(t => {
      const m = calculateTradeMetrics(t);
      if (!map[t.instrument]) map[t.instrument] = { count: 0, pnl: 0, wins: 0 };
      map[t.instrument].count += 1;
      map[t.instrument].pnl += m.pnlNet;
      if (m.isWin) map[t.instrument].wins += 1;
    });
    return map;
  }, [closedTrades]);

  // Build instrument list based on active category
  const instrumentList = useMemo(() => {
    let list: string[] = [];

    if (activeCategory === "traded") {
      list = Object.keys(tradedInstruments).sort((a, b) =>
        (tradedInstruments[b]?.count || 0) - (tradedInstruments[a]?.count || 0)
      );
    } else if (activeCategory === "all") {
      const allInstruments = Object.values(INSTRUMENTS).flat() as string[];
      const tradedKeys = Object.keys(tradedInstruments);
      list = [...new Set([...tradedKeys, ...allInstruments])];
    } else {
      list = [...INSTRUMENTS[activeCategory]];
    }

    if (searchQuery) {
      list = list.filter(i => i.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    return list;
  }, [activeCategory, searchQuery, tradedInstruments]);

  // Compute detail stats for selected instrument
  const detailStats = useMemo(() => {
    if (!selectedInstrument) return null;
    return computeInstrumentStats(trades, selectedInstrument);
  }, [selectedInstrument, trades]);

  if (selectedInstrument && detailStats) {
    return <InstrumentDetailPanel stats={detailStats} onBack={() => setSelectedInstrument(null)} />;
  }

  return (
    <div className="space-y-4">
      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search instruments (e.g. XAUUSD, EUR/USD)..."
            className="pl-9 bg-card/50 border-border/30"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(["traded", "all", ...Object.keys(INSTRUMENTS)] as (InstrumentCategory | "all" | "traded")[]).map(cat => (
            <Button
              key={cat}
              variant={activeCategory === cat ? "default" : "outline"}
              size="sm"
              className="text-xs capitalize"
              onClick={() => setActiveCategory(cat)}
            >
              {cat === "traded" ? `Traded (${Object.keys(tradedInstruments).length})` : cat === "all" ? "All" : INSTRUMENT_LABELS[cat as InstrumentCategory]}
            </Button>
          ))}
        </div>
      </div>

      {/* Instrument Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {instrumentList.map(symbol => {
          const stats = tradedInstruments[symbol];
          const hasData = !!stats;
          const winRate = hasData && stats.count > 0 ? (stats.wins / stats.count) * 100 : 0;

          return (
            <Card
              key={symbol}
              className={`p-3 cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02] border-border/30 ${
                hasData ? "bg-card/60 backdrop-blur-sm" : "bg-card/20 opacity-60"
              }`}
              onClick={() => hasData && setSelectedInstrument(symbol)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm truncate">{symbol}</span>
                {hasData && <ChevronRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
              </div>
              {hasData ? (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{stats.count} trades</span>
                    <span className={winRate >= 50 ? "text-success font-semibold" : "text-destructive font-semibold"}>
                      {winRate.toFixed(0)}%
                    </span>
                  </div>
                  <div className={`text-xs font-semibold ${stats.pnl >= 0 ? "text-success" : "text-destructive"}`}>
                    {stats.pnl >= 0 ? "+" : ""}${stats.pnl.toFixed(2)}
                  </div>
                  {/* Mini win rate bar */}
                  <div className="w-full h-1 bg-muted/30 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${winRate >= 50 ? "bg-success" : "bg-destructive"}`}
                      style={{ width: `${winRate}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-muted-foreground">No trades</p>
              )}
            </Card>
          );
        })}
      </div>

      {instrumentList.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p>No instruments found</p>
        </div>
      )}
    </div>
  );
};

/* ─── Detail Panel for a single instrument ─── */

function InstrumentDetailPanel({ stats, onBack }: { stats: InstrumentStats; onBack: () => void }) {
  const tooltipStyle = {
    backgroundColor: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "0.5rem",
    fontSize: "12px",
  };

  const sessionChartData = Object.entries(stats.sessionData).map(([name, d]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    winRate: d.total > 0 ? Math.round((d.wins / d.total) * 100) : 0,
    trades: d.total,
  }));

  const strategyChartData = Object.entries(stats.strategyData)
    .map(([name, d]) => ({
      name,
      winRate: d.total > 0 ? Math.round((d.wins / d.total) * 100) : 0,
      pnl: d.pnl,
      trades: d.total,
    }))
    .sort((a, b) => b.pnl - a.pnl);

  const directionData = [
    { name: "Long", value: stats.longTrades, rate: stats.longWinRate },
    { name: "Short", value: stats.shortTrades, rate: stats.shortWinRate },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
          <X className="w-4 h-4" /> Back
        </Button>
        <h2 className="text-xl font-bold">{stats.symbol}</h2>
        <Badge variant={stats.totalPnl >= 0 ? "default" : "destructive"} className="text-sm">
          {stats.totalPnl >= 0 ? "+" : ""}${stats.totalPnl.toFixed(2)}
        </Badge>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {[
          { label: "Trades", value: stats.totalTrades.toString(), color: "text-foreground" },
          { label: "Win Rate", value: `${stats.winRate.toFixed(1)}%`, color: stats.winRate >= 50 ? "text-success" : "text-destructive" },
          { label: "Profit Factor", value: stats.profitFactor === Infinity ? "∞" : stats.profitFactor.toFixed(2), color: stats.profitFactor >= 1 ? "text-success" : "text-destructive" },
          { label: "Avg R:R", value: stats.avgRR.toFixed(2), color: "text-primary" },
          { label: "Avg P&L", value: `$${stats.avgPnl.toFixed(2)}`, color: stats.avgPnl >= 0 ? "text-success" : "text-destructive" },
          { label: "Best Win", value: `$${stats.largestWin.toFixed(2)}`, color: "text-success" },
          { label: "Worst Loss", value: `$${stats.largestLoss.toFixed(2)}`, color: "text-destructive" },
          { label: "W / L", value: `${stats.wins} / ${stats.losses}`, color: "text-foreground" },
        ].map(kpi => (
          <div key={kpi.label} className="p-2.5 rounded-lg bg-card/50 border border-border/20">
            <p className="text-[9px] font-medium text-muted-foreground/70 uppercase tracking-wider">{kpi.label}</p>
            <p className={`text-sm font-bold mt-0.5 ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Equity Curve */}
      {stats.equityData.length > 0 && (
        <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4" /> Equity Curve — {stats.symbol}
          </h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.equityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={9} tickLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toFixed(2)}`, "Balance"]} />
                <Line type="monotone" dataKey="balance" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Monthly P&L + Direction */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly */}
        <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm lg:col-span-2">
          <h3 className="text-sm font-semibold mb-3">Monthly P&L</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={9} tickLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="pnl" radius={[3, 3, 0, 0]} maxBarSize={28}>
                  {stats.monthlyData.map((entry, i) => (
                    <Cell key={i} fill={entry.pnl >= 0 ? "hsl(var(--success))" : "hsl(var(--destructive))"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Direction Breakdown */}
        <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
          <h3 className="text-sm font-semibold mb-3">Long vs Short</h3>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={directionData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                  <Cell fill="hsl(var(--primary))" />
                  <Cell fill="hsl(var(--muted-foreground)/0.5)" />
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name: string) => {
                  const d = directionData.find(x => x.name === name);
                  return [`${v} trades (${d?.rate.toFixed(0)}% win)`, name];
                }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 text-xs mt-1">
            {directionData.map(d => (
              <div key={d.name} className="flex items-center gap-1.5">
                {d.name === "Long" ? <ArrowUpRight className="w-3.5 h-3.5 text-primary" /> : <ArrowDownRight className="w-3.5 h-3.5 text-muted-foreground" />}
                <span>{d.name}: {d.value} ({d.rate.toFixed(0)}%)</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Session + Strategy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Session Win Rate */}
        {sessionChartData.length > 0 && (
          <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
            <h3 className="text-sm font-semibold mb-3">Win Rate by Session</h3>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sessionChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickFormatter={v => `${v}%`} />
                  <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={11} width={70} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, "Win Rate"]} />
                  <Bar dataKey="winRate" radius={[0, 3, 3, 0]} maxBarSize={20} fill="hsl(var(--primary))" >
                    <LabelList dataKey="winRate" position="right" fontSize={10} fill="hsl(var(--muted-foreground))" formatter={(v: number) => `${v}%`} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        {/* Strategy PnL */}
        {strategyChartData.length > 0 && (
          <Card className="p-5 border-border/30 bg-card/50 backdrop-blur-sm">
            <h3 className="text-sm font-semibold mb-3">P&L by Strategy</h3>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={strategyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.15)" vertical={false} />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground)/0.5)" fontSize={9} tickLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground)/0.5)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="pnl" radius={[3, 3, 0, 0]} maxBarSize={24}>
                    {strategyChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.pnl >= 0 ? "hsl(var(--success))" : "hsl(var(--destructive))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
