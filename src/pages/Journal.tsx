import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, LogOut, Download, Filter, Pencil, Trash2, Calendar as CalendarIcon, ChevronLeft, ChevronRight, ArrowLeft, Image as ImageIcon } from "lucide-react";
import { PerformanceShareDialog } from "@/components/PerformanceShareDialog";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useTrades, Trade } from "@/hooks/useTrades";
import { exportToCSV } from "@/utils/csvExport";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from "date-fns";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { MotivationalQuote } from "@/components/MotivationalQuote";
import { CSVImport } from "@/components/CSVImport";
import { TradeScreenshot } from "@/components/TradeScreenshot";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const Journal = () => {
  const { signOut } = useAuth();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [instrumentFilter, setInstrumentFilter] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [perfOpen, setPerfOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const { trades, isLoading, deleteTrade } = useTrades({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    instrument: instrumentFilter || undefined,
  });

  const handleDelete = () => {
    if (deleteId) {
      deleteTrade.mutate(deleteId);
      setDeleteId(null);
    }
  };

  const handleExport = () => {
    exportToCSV(trades);
  };

  const calculatePnL = (trade: Trade) => {
    if (!trade.exit_price) return 0;
    return (trade.exit_price - trade.entry_price) * trade.position_size;
  };

  const totalPnL = trades.reduce((sum, trade) => sum + calculatePnL(trade), 0);
  const closedTrades = trades.filter(t => t.exit_price !== null);
  const winningTrades = closedTrades.filter(t => calculatePnL(t) > 0).length;
  const winRate = closedTrades.length > 0 ? ((winningTrades / closedTrades.length) * 100).toFixed(1) : "0.0";

  // Calendar functions
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const getDayData = (day: Date) => {
    const dayTrades = trades.filter(trade => 
      isSameDay(new Date(trade.entry_date), day)
    );
    
    const totalPnL = dayTrades.reduce((sum, trade) => {
      if (trade.exit_price) {
        const metrics = calculateTradeMetrics(trade);
        return sum + metrics.pnlNet;
      }
      return sum;
    }, 0);

    return {
      trades: dayTrades.length,
      pnl: totalPnL,
      isProfitable: totalPnL > 0,
    };
  };

  return (
    <div className="min-h-screen bg-background/80">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <h1 className="text-2xl font-bold">Pipfolio</h1>
              <nav className="hidden md:flex gap-6">
                <Link to="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">Dashboard</Link>
                <Link to="/journal" className="text-primary font-medium">Journal</Link>
                <Link to="/journal/new" className="text-muted-foreground hover:text-foreground transition-colors">New Trade</Link>
                <Link to="/calendar" className="text-muted-foreground hover:text-foreground transition-colors">Calendar</Link>
                <Link to="/goals" className="text-muted-foreground hover:text-foreground transition-colors">Goals</Link>
                <Link to="/risk" className="text-muted-foreground hover:text-foreground transition-colors">Risk</Link>
                <Link to="/ai-insights" className="text-muted-foreground hover:text-foreground transition-colors">AI Insights</Link>
                <Link to="/notes" className="text-muted-foreground hover:text-foreground transition-colors">Notes</Link>
                <Link to="/cars" className="text-muted-foreground hover:text-foreground transition-colors">Cars</Link>
              </nav>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setPerfOpen(true)} disabled={trades.length === 0}>
                <ImageIcon className="w-4 h-4 mr-2" />
                Performance Card
              </Button>
              <Button variant="outline" onClick={handleExport} disabled={trades.length === 0}>
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
              <PerformanceShareDialog open={perfOpen} onOpenChange={setPerfOpen} />
              <ShaderSelector />
              <ThemeToggle />
              <Button variant="outline" onClick={signOut}>Sign Out</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <MotivationalQuote />
        
        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 mt-6">
          <Card className="p-6 bg-card border-border">
            <p className="text-sm text-muted-foreground mb-2">Total P&L</p>
            <p className={`text-3xl font-bold ${totalPnL >= 0 ? 'text-success' : 'text-destructive'}`}>
              ${totalPnL.toFixed(2)}
            </p>
          </Card>
          <Card className="p-6 bg-card border-border">
            <p className="text-sm text-muted-foreground mb-2">Win Rate</p>
            <p className="text-3xl font-bold">{winRate}%</p>
            <p className="text-sm text-muted-foreground mt-1">
              {winningTrades}/{closedTrades.length} trades
            </p>
          </Card>
          <Card className="p-6 bg-card border-border">
            <p className="text-sm text-muted-foreground mb-2">Total Trades</p>
            <p className="text-3xl font-bold">{trades.length}</p>
          </Card>
        </div>

        {/* CSV Import */}
        <div className="mb-6">
          <CSVImport />
        </div>

        {/* Filters */}
        <Card className="p-6 mb-6 bg-card border-border">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">Filters</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">End Date</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">Instrument</label>
              <Input
                placeholder="e.g., AAPL"
                value={instrumentFilter}
                onChange={(e) => setInstrumentFilter(e.target.value)}
              />
            </div>
          </div>
        </Card>

        {/* Trades View */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading trades...</p>
          </div>
        ) : trades.length === 0 ? (
          <Card className="p-12 text-center bg-card border-border">
            <p className="text-lg text-muted-foreground mb-4">No trades found</p>
            <Link to="/journal/new">
              <Button variant="premium">Add Your First Trade</Button>
            </Link>
          </Card>
        ) : (
          <Tabs defaultValue="table" className="space-y-4">
            <TabsList>
              <TabsTrigger value="table">Table View</TabsTrigger>
              <TabsTrigger value="detailed">Detailed View</TabsTrigger>
              <TabsTrigger value="calendar">Calendar View</TabsTrigger>
            </TabsList>

            <TabsContent value="table">
              <Card className="p-6 bg-card border-border overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-sm font-semibold">Date</th>
                      <th className="text-left p-3 text-sm font-semibold">Instrument</th>
                      <th className="text-right p-3 text-sm font-semibold">Entry</th>
                      <th className="text-right p-3 text-sm font-semibold">Exit</th>
                      <th className="text-right p-3 text-sm font-semibold">Size</th>
                      <th className="text-right p-3 text-sm font-semibold">P&L</th>
                      <th className="text-center p-3 text-sm font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.map((trade) => {
                      const pnl = calculatePnL(trade);
                      return (
                        <tr key={trade.id} className="border-b border-border/50 hover:bg-secondary/20">
                          <td className="p-3 text-sm">{new Date(trade.entry_date).toLocaleDateString()}</td>
                          <td className="p-3 font-semibold">{trade.instrument}</td>
                          <td className="p-3 text-right">${Number(trade.entry_price).toFixed(2)}</td>
                          <td className="p-3 text-right">
                            {trade.exit_price ? `$${Number(trade.exit_price).toFixed(2)}` : '-'}
                          </td>
                          <td className="p-3 text-right">{Number(trade.position_size).toFixed(2)}</td>
                          <td className={`p-3 text-right font-semibold ${pnl >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {trade.exit_price ? `${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}` : '-'}
                          </td>
                          <td className="p-3">
                            <div className="flex gap-2 justify-center">
                              <Link to={`/journal/${trade.id}`}>
                                <Button variant="ghost" size="sm" title="Certificate / Details">
                                  <ImageIcon className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Link to={`/journal/edit/${trade.id}`}>
                                <Button variant="ghost" size="sm">
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteId(trade.id)}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>
            </TabsContent>

            <TabsContent value="detailed">
              <div className="grid gap-4">
                {trades.map((trade) => {
                  const pnl = calculatePnL(trade);
                  return (
                    <Card key={trade.id} className="p-6 bg-card border-border">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-2xl font-bold">{trade.instrument}</h3>
                          <p className="text-sm text-muted-foreground">
                            {new Date(trade.entry_date).toLocaleDateString()}
                            {trade.exit_date && ` - ${new Date(trade.exit_date).toLocaleDateString()}`}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Link to={`/journal/edit/${trade.id}`}>
                            <Button variant="outline" size="sm">
                              <Pencil className="w-4 h-4 mr-2" />
                              Edit
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteId(trade.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2 text-destructive" />
                            Delete
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Entry Price</p>
                          <p className="text-lg font-semibold">${Number(trade.entry_price).toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Exit Price</p>
                          <p className="text-lg font-semibold">
                            {trade.exit_price ? `$${Number(trade.exit_price).toFixed(2)}` : '-'}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Position Size</p>
                          <p className="text-lg font-semibold">{Number(trade.position_size).toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">P&L</p>
                          <p className={`text-lg font-semibold ${pnl >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {trade.exit_price ? `${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}` : '-'}
                          </p>
                        </div>
                      </div>

                      {(trade.screenshot_before || trade.screenshot_after) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                          {trade.screenshot_before && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Before / Setup</p>
                              <TradeScreenshot path={trade.screenshot_before} className="max-h-80 object-cover" />
                            </div>
                          )}
                          {trade.screenshot_after && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">After / Result</p>
                              <TradeScreenshot path={trade.screenshot_after} className="max-h-80 object-cover" />
                            </div>
                          )}
                        </div>
                      )}

                      {trade.reason && (
                        <div className="mb-4">
                          <p className="text-sm text-muted-foreground mb-1">Trade Reason</p>
                          <p className="text-sm bg-secondary/20 p-3 rounded-md">{trade.reason}</p>
                        </div>
                      )}

                      {trade.notes && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Notes</p>
                          <p className="text-sm bg-secondary/20 p-3 rounded-md">{trade.notes}</p>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="calendar">
              <Card className="p-6 bg-card border-border">
                <div className="flex items-center justify-between mb-6">
                  <Button variant="outline" size="icon" onClick={previousMonth}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <h2 className="text-2xl font-semibold">
                    {format(currentMonth, "MMMM yyyy")}
                  </h2>
                  <Button variant="outline" size="icon" onClick={nextMonth}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                    <div key={day} className="text-center font-semibold py-2 text-muted-foreground">
                      {day}
                    </div>
                  ))}

                  {Array.from({ length: monthStart.getDay() }).map((_, i) => (
                    <div key={`empty-${i}`} className="aspect-square" />
                  ))}

                  {daysInMonth.map(day => {
                    const dayData = getDayData(day);
                    const isToday = isSameDay(day, new Date());

                    return (
                      <div
                        key={day.toISOString()}
                        className={`aspect-square border rounded-lg p-2 transition-colors ${
                          !isSameMonth(day, currentMonth)
                            ? "opacity-50"
                            : dayData.trades > 0
                            ? dayData.isProfitable
                              ? "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800"
                              : "bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800"
                            : isToday
                            ? "border-primary border-2"
                            : "hover:bg-muted"
                        }`}
                      >
                        <div className="text-sm font-medium mb-1">
                          {format(day, "d")}
                        </div>
                        {dayData.trades > 0 && (
                          <div className="text-xs space-y-1">
                            <div className={`font-medium ${dayData.isProfitable ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                              ${dayData.pnl.toFixed(2)}
                            </div>
                            <div className="text-muted-foreground">
                              {dayData.trades} trade{dayData.trades > 1 ? "s" : ""}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Trade</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this trade? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Journal;
