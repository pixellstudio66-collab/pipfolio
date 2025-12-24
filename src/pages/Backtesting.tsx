import { useState, useMemo } from "react";
import { useBacktests } from "@/hooks/useBacktests";
import { useBacktestTrades } from "@/hooks/useBacktestTrades";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { BacktestForm } from "@/components/BacktestForm";
import { BacktestTable } from "@/components/BacktestTable";
import { BacktestAnalytics } from "@/components/BacktestAnalytics";
import { EquityCurveChart } from "@/components/charts/EquityCurveChart";
import { WinLossDistribution } from "@/components/charts/WinLossDistribution";
import { PerformanceBreakdown } from "@/components/charts/PerformanceBreakdown";
import { PerformanceHeatmap } from "@/components/charts/PerformanceHeatmap";
import { InstrumentsSection } from "@/components/InstrumentsSection";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { ThemeBackground } from "@/components/ThemeBackground";
import { Plus, Trash2, FileText, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

const Backtesting = () => {
  const { backtests, createBacktest, deleteBacktest } = useBacktests();
  const [selectedBacktestId, setSelectedBacktestId] = useState<string>('');
  const { trades, createTrade, deleteTrade } = useBacktestTrades(selectedBacktestId);
  
  const [newSessionOpen, setNewSessionOpen] = useState(false);
  const [newSessionForm, setNewSessionForm] = useState({
    name: '',
    strategy_name: '',
    notes: '',
  });

  const handleCreateSession = () => {
    createBacktest.mutate(newSessionForm, {
      onSuccess: (data) => {
        setNewSessionOpen(false);
        setSelectedBacktestId(data.id);
        setNewSessionForm({ name: '', strategy_name: '', notes: '' });
      },
    });
  };

  const selectedBacktest = backtests?.find(b => b.id === selectedBacktestId);

  // Calculate equity curve data
  const equityCurveData = useMemo(() => {
    if (!trades || trades.length === 0) return [];
    
    const sortedTrades = [...trades]
      .filter(t => t.exit_price && t.pnl !== null)
      .sort((a, b) => new Date(a.trade_date).getTime() - new Date(b.trade_date).getTime());
    
    let runningBalance = 0;
    return sortedTrades.map(trade => {
      runningBalance += trade.pnl || 0;
      return {
        date: format(new Date(trade.trade_date), 'MMM dd'),
        balance: runningBalance,
        pnl: trade.pnl || 0,
      };
    });
  }, [trades]);

  // Convert backtest trades to format compatible with WinLossDistribution
  const tradesForCharts = useMemo(() => {
    if (!trades) return [];
    return trades.map(trade => ({
      ...trade,
      id: trade.id,
      user_id: trade.user_id,
      entry_date: trade.trade_date,
      exit_date: trade.trade_date,
      exit_time: null,
      entry_time: null,
      instrument: trade.symbol,
      position_type: trade.direction,
      fees: 0,
      created_at: trade.created_at,
      updated_at: trade.updated_at,
    }));
  }, [trades]);

  return (
    <>
      <ThemeBackground />
      <div className="container mx-auto p-6 space-y-6 relative z-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-4xl font-bold mb-2">Backtesting Lab</h1>
            <p className="text-muted-foreground">Test and analyze your trading strategies with historical data</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ShaderSelector />
          <Dialog open={newSessionOpen} onOpenChange={setNewSessionOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Session
              </Button>
            </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Backtest Session</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Session Name *</Label>
                <Input
                  value={newSessionForm.name}
                  onChange={(e) => setNewSessionForm({ ...newSessionForm, name: e.target.value })}
                  placeholder="Breakout Strategy - March 2025"
                />
              </div>
              <div>
                <Label>Strategy Name</Label>
                <Input
                  value={newSessionForm.strategy_name}
                  onChange={(e) => setNewSessionForm({ ...newSessionForm, strategy_name: e.target.value })}
                  placeholder="15-min Breakouts"
                />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={newSessionForm.notes}
                  onChange={(e) => setNewSessionForm({ ...newSessionForm, notes: e.target.value })}
                  placeholder="Strategy details, rules, market conditions..."
                  rows={3}
                />
              </div>
              <Button onClick={handleCreateSession} className="w-full">
                Create Session
              </Button>
            </div>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sessions Sidebar */}
        <Card className="lg:col-span-1 p-4 h-fit">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Backtest Sessions
          </h3>
          {!backtests || backtests.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No sessions yet. Create your first backtest session.
            </p>
          ) : (
            <div className="space-y-2">
              {backtests.map((backtest) => (
                <div
                  key={backtest.id}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedBacktestId === backtest.id
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-accent'
                  }`}
                  onClick={() => setSelectedBacktestId(backtest.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{backtest.name}</p>
                      {backtest.strategy_name && (
                        <p className="text-xs opacity-80 mt-1">{backtest.strategy_name}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteBacktest.mutate(backtest.id);
                        if (selectedBacktestId === backtest.id) setSelectedBacktestId('');
                      }}
                      className="h-6 w-6 p-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-6">
          {!selectedBacktestId ? (
            <Card className="p-12 text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">Select or Create a Backtest Session</h3>
              <p className="text-muted-foreground mb-6">
                Choose an existing session from the sidebar or create a new one to start adding backtest trades.
              </p>
              <Button onClick={() => setNewSessionOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create First Session
              </Button>
            </Card>
          ) : (
            <>
              {selectedBacktest && (
                <Card className="p-6">
                  <h2 className="text-2xl font-bold mb-2">{selectedBacktest.name}</h2>
                  {selectedBacktest.strategy_name && (
                    <p className="text-muted-foreground mb-2">Strategy: {selectedBacktest.strategy_name}</p>
                  )}
                  {selectedBacktest.notes && (
                    <p className="text-sm text-muted-foreground">{selectedBacktest.notes}</p>
                  )}
                </Card>
              )}

              {trades && trades.length > 0 && (
                <>
                  <BacktestAnalytics trades={trades} />
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {equityCurveData.length > 0 && <EquityCurveChart data={equityCurveData} />}
                    {tradesForCharts.length > 0 && <WinLossDistribution trades={tradesForCharts as any} />}
                  </div>

                  {tradesForCharts.length > 0 && <PerformanceBreakdown trades={tradesForCharts as any} />}
                  
                  {trades && trades.length > 0 && <PerformanceHeatmap trades={trades} />}
                  
                  <InstrumentsSection trades={trades} />
                </>
              )}

              <div>
                <h3 className="text-xl font-semibold mb-4">Add Backtest Trade</h3>
                <BacktestForm
                  backtestId={selectedBacktestId}
                  onSubmit={(trade) => createTrade.mutate(trade)}
                />
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-4">Trade History</h3>
                <BacktestTable
                  trades={trades || []}
                  onDelete={(id) => deleteTrade.mutate(id)}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </>
  );
};

export default Backtesting;
