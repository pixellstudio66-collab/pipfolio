import { useState } from "react";
import { motion } from "framer-motion";
import { Database, TrendingUp, TrendingDown, AlertCircle, Brain, Filter, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "react-router-dom";
import { useTrades, Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

type TradeView = "all" | "winners" | "losers" | "rulebreaks" | "emotional";

export const TradesSection = () => {
  const [view, setView] = useState<TradeView>("all");
  const { trades, isLoading } = useTrades();

  const getFilteredTrades = () => {
    const closedTrades = trades.filter(t => t.exit_price !== null);
    
    switch (view) {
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

  const filteredTrades = getFilteredTrades().slice(0, 5);

  const getEmotionColor = (emotion: string | null) => {
    switch (emotion) {
      case "calm":
      case "confident":
      case "discipline":
        return "bg-success/20 text-success";
      case "fear":
      case "greed":
      case "revenge":
        return "bg-destructive/20 text-destructive";
      case "fomo":
        return "bg-orange-500/20 text-orange-500";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const tabs: { value: TradeView; label: string; icon: React.ReactNode }[] = [
    { value: "all", label: "All", icon: <Database className="w-3 h-3" /> },
    { value: "winners", label: "Winners", icon: <TrendingUp className="w-3 h-3" /> },
    { value: "losers", label: "Losers", icon: <TrendingDown className="w-3 h-3" /> },
    { value: "rulebreaks", label: "Rule Breaks", icon: <AlertCircle className="w-3 h-3" /> },
    { value: "emotional", label: "Emotional", icon: <Brain className="w-3 h-3" /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-primary rounded-full" />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
            <Database className="w-4 h-4" />
            Trades Database
          </h3>
        </div>
        <Link to="/journal/new">
          <Button variant="ghost" size="sm" className="gap-1 text-xs">
            <Plus className="w-3 h-3" />
            New Trade
          </Button>
        </Link>
      </div>

      <Tabs value={view} onValueChange={(v) => setView(v as TradeView)}>
        <TabsList className="w-full grid grid-cols-5 mb-4 h-9">
          {tabs.map((tab) => (
            <TabsTrigger 
              key={tab.value} 
              value={tab.value}
              className="text-xs gap-1"
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={view} className="mt-0">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredTrades.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Database className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No trades in this view</p>
            </div>
          ) : (
            <div className="space-y-2 overflow-x-auto">
              <div className="min-w-[600px]">
                {/* Header */}
                <div className="grid grid-cols-8 gap-2 px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border/30">
                  <span>Date</span>
                  <span>Symbol</span>
                  <span>Direction</span>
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
                        <div className="grid grid-cols-8 gap-2 px-3 py-2.5 text-sm hover:bg-muted/30 transition-colors rounded-lg cursor-pointer items-center">
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(trade.entry_date), "MMM d")}
                          </span>
                          <span className="font-medium">{trade.instrument}</span>
                          <span className={`text-xs ${
                            trade.position_type === "long" 
                              ? "text-success" 
                              : "text-destructive"
                          }`}>
                            {trade.position_type?.toUpperCase() || "—"}
                          </span>
                          <span className="text-xs">${trade.entry_price}</span>
                          <span className="text-xs">${trade.exit_price || "—"}</span>
                          <span className={`font-semibold text-xs ${
                            isProfitable ? "text-success" : "text-destructive"
                          }`}>
                            {isProfitable ? "+" : ""}${metrics.pnlNet.toFixed(2)}
                          </span>
                          <span className={`text-xs px-1.5 py-0.5 rounded-full ${getEmotionColor(trade.emotion_tag)}`}>
                            {trade.emotion_tag || "—"}
                          </span>
                          <span className="text-xs font-medium">
                            {trade.trade_grade || "—"}
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Link to="/journal" className="block mt-4">
        <Button variant="outline" size="sm" className="w-full text-xs">
          View All Trades
        </Button>
      </Link>
    </motion.div>
  );
};
