import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Plus,
  Download,
  Filter,
  Pencil,
  Trash2,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Image as ImageIcon,
  Upload,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { PerformanceShareDialog } from "@/components/PerformanceShareDialog";
import { Link } from "react-router-dom";
import { useTrades, Trade } from "@/hooks/useTrades";
import { exportToCSV } from "@/utils/csvExport";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from "date-fns";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Journal = () => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [instrumentFilter, setInstrumentFilter] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [perfOpen, setPerfOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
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

  // Real P&L: direction-aware, instrument-aware, net of fees
  const calculatePnL = (trade: Trade) => {
    if (trade.exit_price === null || trade.exit_price === undefined) return 0;
    return calculateTradeMetrics(trade).pnlNet;
  };

  const closedTrades = trades.filter((t) => t.exit_price !== null);
  const totalPnL = closedTrades.reduce((sum, t) => sum + calculatePnL(t), 0);
  const winningTrades = closedTrades.filter((t) => calculatePnL(t) > 0).length;
  const losingTrades = closedTrades.filter((t) => calculatePnL(t) < 0).length;
  const winRate = closedTrades.length > 0 ? (winningTrades / closedTrades.length) * 100 : 0;
  const grossWin = closedTrades.reduce((s, t) => (calculatePnL(t) > 0 ? s + calculatePnL(t) : s), 0);
  const grossLoss = Math.abs(closedTrades.reduce((s, t) => (calculatePnL(t) < 0 ? s + calculatePnL(t) : s), 0));
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;
  const avgTrade = closedTrades.length > 0 ? totalPnL / closedTrades.length : 0;

  // Calendar helpers
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const previousMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));

  const getDayData = (day: Date) => {
    const dayTrades = trades.filter((t) => isSameDay(new Date(t.entry_date), day));
    const pnl = dayTrades.reduce((s, t) => (t.exit_price ? s + calculateTradeMetrics(t).pnlNet : s), 0);
    return { trades: dayTrades.length, pnl, isProfitable: pnl > 0 };
  };

  const filtersActive = !!(startDate || endDate || instrumentFilter);

  return (
    <div className="min-h-screen">
      {/* Slim header */}
      <header className="border-b border-border/40 bg-background/60 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight truncate">Journal</h1>
              <p className="text-[11px] text-muted-foreground hidden sm:block">
                {trades.length} {trades.length === 1 ? "trade" : "trades"} logged
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/journal/new">
              <Button size="sm" className="h-8">
                <Plus className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Log Trade</span>
              </Button>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="More actions">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onSelect={() => setCsvOpen(true)}>
                  <Upload className="w-4 h-4 mr-2" /> Import CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => exportToCSV(trades)}
                  disabled={trades.length === 0}
                >
                  <Download className="w-4 h-4 mr-2" /> Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => setPerfOpen(true)}
                  disabled={trades.length === 0}
                >
                  <ImageIcon className="w-4 h-4 mr-2" /> Performance card
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Glass KPI strip — live journal numbers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-primary/20 bg-primary/[0.06] backdrop-blur-xl p-4 shadow-[0_8px_30px_-12px_hsl(var(--primary)/0.5)]">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Net P&L</p>
            <p
              className={`text-xl sm:text-2xl font-semibold mt-1 tabular-nums ${
                totalPnL >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {totalPnL >= 0 ? "+" : "-"}${Math.abs(totalPnL).toFixed(2)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Avg {avgTrade >= 0 ? "+" : "-"}${Math.abs(avgTrade).toFixed(2)} / trade
            </p>
          </div>
          <div className="rounded-2xl border border-primary/20 bg-primary/[0.06] backdrop-blur-xl p-4 shadow-[0_8px_30px_-12px_hsl(var(--primary)/0.5)]">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Win rate</p>
            <p className="text-xl sm:text-2xl font-semibold mt-1 tabular-nums">{winRate.toFixed(0)}%</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {winningTrades}W / {losingTrades}L of {closedTrades.length} closed
            </p>
          </div>
          <div className="rounded-2xl border border-primary/20 bg-primary/[0.06] backdrop-blur-xl p-4 shadow-[0_8px_30px_-12px_hsl(var(--primary)/0.5)]">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Profit factor</p>
            <p className="text-xl sm:text-2xl font-semibold mt-1 tabular-nums">
              {Number.isFinite(profitFactor) ? profitFactor.toFixed(2) : "∞"}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              ${grossWin.toFixed(0)} won / ${grossLoss.toFixed(0)} lost
            </p>
          </div>
          <div className="rounded-2xl border border-primary/20 bg-primary/[0.06] backdrop-blur-xl p-4 shadow-[0_8px_30px_-12px_hsl(var(--primary)/0.5)]">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Trades</p>
            <p className="text-xl sm:text-2xl font-semibold mt-1 tabular-nums">{trades.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {trades.length - closedTrades.length} still open
            </p>
          </div>
        </div>

        {/* Trades — primary content */}
        {isLoading ? (
          <Card className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
          </Card>
        ) : trades.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-base font-medium mb-1">No trades yet</p>
            <p className="text-sm text-muted-foreground mb-5">
              Log your first trade to start building your journal.
            </p>
            <div className="flex items-center justify-center gap-2">
              <Link to="/journal/new">
                <Button>
                  <Plus className="w-4 h-4 mr-1.5" /> Log a trade
                </Button>
              </Link>
              <Button variant="outline" onClick={() => setCsvOpen(true)}>
                <Upload className="w-4 h-4 mr-1.5" /> Import CSV
              </Button>
            </div>
          </Card>
        ) : (
          <Tabs defaultValue="table" className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <TabsList className="h-9">
                <TabsTrigger value="table" className="text-xs">Table</TabsTrigger>
                <TabsTrigger value="detailed" className="text-xs">Detailed</TabsTrigger>
                <TabsTrigger value="calendar" className="text-xs">Calendar</TabsTrigger>
              </TabsList>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground"
                onClick={() => setFiltersOpen((v) => !v)}
              >
                <Filter className="w-3.5 h-3.5 mr-1.5" />
                Filters
                {filtersActive && (
                  <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-primary" />
                )}
                {filtersOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 ml-1" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 ml-1" />
                )}
              </Button>
            </div>

            {filtersOpen && (
              <Card className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Start date</label>
                    <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">End date</label>
                    <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Instrument</label>
                    <Input
                      placeholder="e.g. XAUUSD"
                      value={instrumentFilter}
                      onChange={(e) => setInstrumentFilter(e.target.value)}
                    />
                  </div>
                </div>
                {filtersActive && (
                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setStartDate("");
                        setEndDate("");
                        setInstrumentFilter("");
                      }}
                    >
                      Clear filters
                    </Button>
                  </div>
                )}
              </Card>
            )}

            <TabsContent value="table" className="mt-0">
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 text-muted-foreground">
                        <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider font-medium">Date</th>
                        <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider font-medium">Instrument</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider font-medium">Entry</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider font-medium">Exit</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider font-medium">Size</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider font-medium">P&amp;L</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trades.map((trade) => {
                        const pnl = calculatePnL(trade);
                        return (
                          <tr key={trade.id} className="border-b border-border/30 last:border-0 hover:bg-muted/20">
                            <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                              {format(new Date(trade.entry_date), "MMM d, yyyy")}
                            </td>
                            <td className="px-4 py-3 font-medium">{trade.instrument}</td>
                            <td className="px-4 py-3 text-right tabular-nums">${Number(trade.entry_price).toFixed(2)}</td>
                            <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                              {trade.exit_price ? `$${Number(trade.exit_price).toFixed(2)}` : "—"}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                              {Number(trade.position_size).toFixed(2)}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold tabular-nums ${
                                trade.exit_price ? (pnl >= 0 ? "text-emerald-400" : "text-red-400") : "text-muted-foreground"
                              }`}
                            >
                              {trade.exit_price ? `${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)}` : "—"}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-0.5 justify-end">
                                <Link to={`/journal/${trade.id}`}>
                                  <Button variant="ghost" size="icon" className="h-7 w-7" title="Details">
                                    <ImageIcon className="w-3.5 h-3.5" />
                                  </Button>
                                </Link>
                                <Link to={`/journal/edit/${trade.id}`}>
                                  <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit">
                                    <Pencil className="w-3.5 h-3.5" />
                                  </Button>
                                </Link>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  title="Delete"
                                  onClick={() => setDeleteId(trade.id)}
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="detailed" className="mt-0">
              <div className="grid gap-3">
                {trades.map((trade) => {
                  const pnl = calculatePnL(trade);
                  return (
                    <Card key={trade.id} className="p-5">
                      <div className="flex justify-between items-start mb-4 gap-3">
                        <div className="min-w-0">
                          <h3 className="text-lg font-semibold truncate">{trade.instrument}</h3>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(trade.entry_date), "MMM d, yyyy")}
                            {trade.exit_date && ` → ${format(new Date(trade.exit_date), "MMM d, yyyy")}`}
                          </p>
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <Link to={`/journal/edit/${trade.id}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Pencil className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setDeleteId(trade.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Entry</p>
                          <p className="text-sm font-semibold tabular-nums">${Number(trade.entry_price).toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Exit</p>
                          <p className="text-sm font-semibold tabular-nums">
                            {trade.exit_price ? `$${Number(trade.exit_price).toFixed(2)}` : "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Size</p>
                          <p className="text-sm font-semibold tabular-nums">{Number(trade.position_size).toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">P&amp;L</p>
                          <p
                            className={`text-sm font-semibold tabular-nums ${
                              trade.exit_price ? (pnl >= 0 ? "text-emerald-400" : "text-red-400") : "text-muted-foreground"
                            }`}
                          >
                            {trade.exit_price ? `${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)}` : "—"}
                          </p>
                        </div>
                      </div>

                      {(trade.screenshot_before || trade.screenshot_after) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                          {trade.screenshot_before && (
                            <div>
                              <p className="text-[11px] text-muted-foreground mb-1">Before</p>
                              <TradeScreenshot path={trade.screenshot_before} className="max-h-64 object-cover rounded-md" />
                            </div>
                          )}
                          {trade.screenshot_after && (
                            <div>
                              <p className="text-[11px] text-muted-foreground mb-1">After</p>
                              <TradeScreenshot path={trade.screenshot_after} className="max-h-64 object-cover rounded-md" />
                            </div>
                          )}
                        </div>
                      )}

                      {trade.reason && (
                        <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-md mb-2">{trade.reason}</p>
                      )}
                      {trade.notes && (
                        <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-md">{trade.notes}</p>
                      )}
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="calendar" className="mt-0">
              <Card className="p-4 sm:p-5">
                <div className="flex items-center justify-between mb-4">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={previousMonth}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <h2 className="text-sm sm:text-base font-semibold">{format(currentMonth, "MMMM yyyy")}</h2>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div key={day} className="text-center text-[10px] sm:text-xs font-medium py-1.5 text-muted-foreground">
                      {day}
                    </div>
                  ))}

                  {Array.from({ length: monthStart.getDay() }).map((_, i) => (
                    <div key={`empty-${i}`} className="aspect-square" />
                  ))}

                  {daysInMonth.map((day) => {
                    const dayData = getDayData(day);
                    const isToday = isSameDay(day, new Date());
                    return (
                      <div
                        key={day.toISOString()}
                        className={`aspect-square rounded-md p-1.5 text-[10px] sm:text-xs transition-colors border border-border/30 ${
                          !isSameMonth(day, currentMonth)
                            ? "opacity-40"
                            : dayData.trades > 0
                            ? dayData.isProfitable
                              ? "bg-emerald-500/10 border-emerald-500/30"
                              : "bg-red-500/10 border-red-500/30"
                            : isToday
                            ? "border-primary/50"
                            : "hover:bg-muted/20"
                        }`}
                      >
                        <div className="font-medium">{format(day, "d")}</div>
                        {dayData.trades > 0 && (
                          <div className="mt-0.5 space-y-0.5">
                            <div
                              className={`font-semibold tabular-nums text-[10px] sm:text-xs ${
                                dayData.isProfitable ? "text-emerald-400" : "text-red-400"
                              }`}
                            >
                              {dayData.pnl >= 0 ? "+" : ""}${dayData.pnl.toFixed(0)}
                            </div>
                            <div className="text-[9px] text-muted-foreground">
                              {dayData.trades}T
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

      {/* CSV Import dialog */}
      <Dialog open={csvOpen} onOpenChange={setCsvOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import trades from CSV</DialogTitle>
          </DialogHeader>
          <CSVImport />
        </DialogContent>
      </Dialog>

      <PerformanceShareDialog open={perfOpen} onOpenChange={setPerfOpen} />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete trade?</AlertDialogTitle>
            <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Journal;
