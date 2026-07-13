import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Filter, Plus, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTrades } from "@/hooks/useTrades";
import { calculatePortfolioMetrics } from "@/utils/tradeCalculations";
import { JournalTradeCard } from "@/components/journal/JournalTradeCard";

const JournalDE = () => {
  const { trades, isLoading } = useTrades();

  const [instrument, setInstrument] = useState("");
  const [session, setSession] = useState<string>("all");
  const [grade, setGrade] = useState<string>("all");
  const [result, setResult] = useState<string>("all");
  const [hasChart, setHasChart] = useState<string>("all");

  const filtered = useMemo(() => {
    return trades.filter((t) => {
      if (instrument && !t.instrument.toLowerCase().includes(instrument.toLowerCase())) return false;
      if (session !== "all" && t.session_tag !== session) return false;
      if (grade !== "all" && t.trade_grade !== grade) return false;
      if (hasChart === "yes" && !t.screenshot_before && !t.screenshot_after) return false;
      if (hasChart === "no" && (t.screenshot_before || t.screenshot_after)) return false;
      if (result !== "all" && t.exit_price != null) {
        const isWin = t.position_type === "long"
          ? Number(t.exit_price) > Number(t.entry_price)
          : Number(t.exit_price) < Number(t.entry_price);
        if (result === "win" && !isWin) return false;
        if (result === "loss" && isWin) return false;
      }
      return true;
    });
  }, [trades, instrument, session, grade, result, hasChart]);

  const stats = useMemo(() => calculatePortfolioMetrics(filtered), [filtered]);

  return (
    <div className="min-h-screen px-4 sm:px-6 py-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Link to="/dashboard">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" /> Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Journal D&amp;E</h1>
            <p className="text-xs text-muted-foreground">Every journaled trade, its chart, and its story — in one grid.</p>
          </div>
        </div>
        <Link to="/journal/new">
          <Button size="sm">
            <Plus className="w-4 h-4 mr-2" /> New Trade
          </Button>
        </Link>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Trades</p>
          <p className="text-2xl font-bold">{stats.totalTrades}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Win Rate</p>
          <p className="text-2xl font-bold">{stats.winRate.toFixed(1)}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Net P&amp;L</p>
          <p className={`text-2xl font-bold ${stats.totalPnL >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {stats.totalPnL >= 0 ? "+" : ""}${stats.totalPnL.toFixed(2)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Avg R:R</p>
          <p className="text-2xl font-bold">{stats.avgRR.toFixed(2)}</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 mb-6">
        <div className="flex items-center gap-2 mb-3 text-sm font-medium text-muted-foreground">
          <Filter className="w-4 h-4" /> Filters
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Input placeholder="Instrument…" value={instrument} onChange={(e) => setInstrument(e.target.value)} />
          <Select value={session} onValueChange={setSession}>
            <SelectTrigger><SelectValue placeholder="Session" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sessions</SelectItem>
              <SelectItem value="asia">Asia</SelectItem>
              <SelectItem value="london">London</SelectItem>
              <SelectItem value="ny">New York</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <Select value={grade} onValueChange={setGrade}>
            <SelectTrigger><SelectValue placeholder="Grade" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All grades</SelectItem>
              {["A+", "A", "B", "C", "D", "F"].map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={result} onValueChange={setResult}>
            <SelectTrigger><SelectValue placeholder="Result" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All results</SelectItem>
              <SelectItem value="win">Wins</SelectItem>
              <SelectItem value="loss">Losses</SelectItem>
            </SelectContent>
          </Select>
          <Select value={hasChart} onValueChange={setHasChart}>
            <SelectTrigger><SelectValue placeholder="Chart" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="yes">With chart</SelectItem>
              <SelectItem value="no">No chart</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Grid */}
      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading trades…</div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <ImageIcon className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-muted-foreground mb-4">No trades match your filters yet.</p>
          <Link to="/journal/new">
            <Button><Plus className="w-4 h-4 mr-2" /> Journal your first trade</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((t) => (
            <JournalTradeCard key={t.id} trade={t} />
          ))}
        </div>
      )}
    </div>
  );
};

export default JournalDE;
