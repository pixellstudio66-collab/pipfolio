import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TradeCard } from "@/components/TradeCard";
import { MetricsCard } from "@/components/MetricsCard";
import { Plus, TrendingUp, Target, Award, DollarSign } from "lucide-react";
import { Link } from "react-router-dom";

// Sample data - will be replaced with real data later
const sampleTrades = [
  {
    id: "1",
    symbol: "AAPL",
    type: "long" as const,
    entryPrice: 175.50,
    exitPrice: 182.30,
    quantity: 100,
    pnl: 680,
    date: "2025-10-01",
    strategy: "Breakout",
    emotion: "Confident"
  },
  {
    id: "2",
    symbol: "TSLA",
    type: "short" as const,
    entryPrice: 245.80,
    exitPrice: 238.20,
    quantity: 50,
    pnl: 380,
    date: "2025-09-28",
    strategy: "Reversal",
    emotion: "Cautious"
  },
  {
    id: "3",
    symbol: "NVDA",
    type: "long" as const,
    entryPrice: 450.20,
    exitPrice: 445.50,
    quantity: 75,
    pnl: -352.50,
    date: "2025-09-25",
    strategy: "Momentum",
    emotion: "Optimistic"
  }
];

const Journal = () => {
  const totalPnL = sampleTrades.reduce((sum, trade) => sum + trade.pnl, 0);
  const winningTrades = sampleTrades.filter(t => t.pnl > 0).length;
  const winRate = ((winningTrades / sampleTrades.length) * 100).toFixed(1);
  const bestTrade = Math.max(...sampleTrades.map(t => t.pnl));
  const avgWin = sampleTrades.filter(t => t.pnl > 0).reduce((sum, t) => sum + t.pnl, 0) / winningTrades;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              TradeJournal
            </h1>
          </Link>
          <Link to="/journal/new">
            <Button variant="premium">
              <Plus className="w-4 h-4 mr-2" />
              New Trade
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Metrics Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricsCard
            title="Total P&L"
            value={`$${totalPnL.toFixed(2)}`}
            icon={DollarSign}
            subtitle={totalPnL >= 0 ? "Overall Profit" : "Overall Loss"}
          />
          <MetricsCard
            title="Win Rate"
            value={`${winRate}%`}
            icon={Target}
            subtitle={`${winningTrades}/${sampleTrades.length} trades`}
          />
          <MetricsCard
            title="Best Trade"
            value={`$${bestTrade.toFixed(2)}`}
            icon={Award}
            subtitle="Highest profit"
          />
          <MetricsCard
            title="Avg Win"
            value={`$${avgWin.toFixed(2)}`}
            icon={TrendingUp}
            subtitle="Per winning trade"
          />
        </div>

        {/* Trade List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold">Recent Trades</h2>
            <div className="text-sm text-muted-foreground">
              {sampleTrades.length} total trades
            </div>
          </div>

          <div className="grid gap-4">
            {sampleTrades.map((trade) => (
              <TradeCard key={trade.id} trade={trade} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Journal;
