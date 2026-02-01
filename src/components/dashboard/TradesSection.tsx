import { useState } from "react";
import { motion } from "framer-motion";
import { Database, TrendingUp, TrendingDown, AlertCircle, Brain, Plus, ArrowRight, List, Kanban, Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useTrades, Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterTabs, ViewSwitcher } from "@/components/ui/view-switcher";

type TradeFilter = "all" | "winners" | "losers" | "rulebreaks" | "emotional";
type TradeViewMode = "table" | "board" | "timeline";

export const TradesSection = () => {
  const [filter, setFilter] = useState<TradeFilter>("all");
  const [viewMode, setViewMode] = useState<TradeViewMode>("table");
  const { trades, isLoading } = useTrades();

  const getFilteredTrades = () => {
    const closedTrades = trades.filter(t => t.exit_price !== null);
    
    switch (filter) {
      case "winners":
        return closedTrades.filter(t => {
          const metrics = calculateTradeMetrics(t);
          return metrics.pnlNet > 0;
        });
      case "losers":
        return closedTrades.filter(t => {
          const metrics = calculateTradeMetrics(t);
          return metrics.pnlNet < 0;
        });
      case "rulebreaks":
        return closedTrades.filter(t => 
          t.trade_grade === "D" || t.trade_grade === "F"
        );
      case "emotional":
        return closedTrades.filter(t => 
          t.emotion_tag === "fear" || t.emotion_tag === "greed" || 
          t.emotion_tag === "revenge" || t.emotion_tag === "fomo"
        );
      default:
        return closedTrades;
    }
  };

  const allClosedTrades = trades.filter(t => t.exit_price !== null);
  const filterCounts = {
    all: allClosedTrades.length,
    winners: allClosedTrades.filter(t => calculateTradeMetrics(t).pnlNet > 0).length,
    losers: allClosedTrades.filter(t => calculateTradeMetrics(t).pnlNet < 0).length,
    rulebreaks: allClosedTrades.filter(t => t.trade_grade === "D" || t.trade_grade === "F").length,
    emotional: allClosedTrades.filter(t => 
      t.emotion_tag === "fear" || t.emotion_tag === "greed" || 
      t.emotion_tag === "revenge" || t.emotion_tag === "fomo"
    ).length,
  };

  const filteredTrades = getFilteredTrades().slice(0, 5);

  const getEmotionBadge = (emotion: string | null) => {
    switch (emotion) {
      case "calm":
      case "confident":
      case "discipline":
        return "notion-badge-success";
      case "fear":
      case "greed":
      case "revenge":
        return "notion-badge-danger";
      case "fomo":
        return "notion-badge-warning";
      default:
        return "notion-badge-muted";
    }
  };

  const filterTabs = [
    { id: "all", label: "All", count: filterCounts.all },
    { id: "winners", label: "Winners", count: filterCounts.winners, color: "hsl(142 71% 45%)" },
    { id: "losers", label: "Losers", count: filterCounts.losers, color: "hsl(0 72% 51%)" },
    { id: "rulebreaks", label: "Breaks", count: filterCounts.rulebreaks, color: "hsl(45 93% 47%)" },
    { id: "emotional", label: "Emotional", count: filterCounts.emotional },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="notion-card-elevated p-6"
    >
      {/* Database Header */}
      <div className="notion-database-header">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-muted-foreground" />
          <h2 className="notion-database-title">Trades Database</h2>
        </div>
        <div className="flex items-center gap-3">
          <ViewSwitcher
            currentView={viewMode}
            onViewChange={(v) => setViewMode(v as TradeViewMode)}
            availableViews={["table", "board", "timeline"]}
          />
          <Link to="/journal/new">
            <Button size="sm" className="gap-1.5 h-8">
              <Plus className="w-3.5 h-3.5" />
              New
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <FilterTabs
        tabs={filterTabs}
        activeTab={filter}
        onTabChange={(id) => setFilter(id as TradeFilter)}
        className="mb-4"
      />

      {/* Content */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="text-center py-10">
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-muted/50 flex items-center justify-center">
            <Database className="w-6 h-6 text-muted-foreground/50" />
          </div>
          <p className="text-sm text-muted-foreground">No trades in this view</p>
        </div>
      ) : (
        <div className="space-y-1 overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Header */}
            <div className="grid grid-cols-8 gap-2 px-3 py-2 notion-table-header">
              <span>Date</span>
              <span>Symbol</span>
              <span>Dir</span>
              <span>Entry</span>
              <span>Exit</span>
              <span>P/L</span>
              <span>Emotion</span>
              <span>Grade</span>
            </div>

            {/* Rows */}
            {filteredTrades.map((trade, index) => {
              const metrics = calculateTradeMetrics(trade);
              const isProfitable = metrics.pnlNet > 0;

              return (
                <motion.div
                  key={trade.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.03 }}
                >
                  <Link to={`/journal/${trade.id}`}>
                    <div className="group grid grid-cols-8 gap-2 px-3 py-2.5 text-sm notion-table-row items-center">
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(trade.entry_date), "MMM d")}
                      </span>
                      <span className="font-medium text-xs">{trade.instrument}</span>
                      <span className={`text-xs font-medium ${
                        trade.position_type === "long" 
                          ? "text-success" 
                          : "text-destructive"
                      }`}>
                        {trade.position_type?.toUpperCase() || "—"}
                      </span>
                      <span className="text-xs text-muted-foreground">${trade.entry_price}</span>
                      <span className="text-xs text-muted-foreground">${trade.exit_price || "—"}</span>
                      <span className={`font-semibold text-xs ${
                        isProfitable ? "text-success" : "text-destructive"
                      }`}>
                        {isProfitable ? "+" : ""}${metrics.pnlNet.toFixed(2)}
                      </span>
                      <span className={`${getEmotionBadge(trade.emotion_tag)} text-[10px]`}>
                        {trade.emotion_tag || "—"}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-semibold">
                          {trade.trade_grade || "—"}
                        </span>
                        <ArrowRight className="w-3 h-3 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      <Link to="/journal" className="block mt-4">
        <Button variant="ghost" size="sm" className="w-full text-xs h-9 border border-border/30 hover:bg-muted/30">
          View All Trades
        </Button>
      </Link>
    </motion.div>
  );
};
