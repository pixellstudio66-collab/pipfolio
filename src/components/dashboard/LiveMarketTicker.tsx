import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, RefreshCw } from "lucide-react";
import { fetchRealQuotes } from "@/utils/chartAnalysis";

interface MarketData {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
}

const SYMBOLS = ["BTC/USD", "ETH/USD", "EUR/USD", "XAU/USD"];
const DISPLAY: Record<string, string> = {
  "BTC/USD": "BTC/USD",
  "ETH/USD": "ETH/USD",
  "EUR/USD": "EUR/USD",
  "XAU/USD": "GOLD",
};

export const LiveMarketTicker = () => {
  const [marketData, setMarketData] = useState<MarketData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const fetchMarketData = async () => {
    try {
      const quotes = await fetchRealQuotes(SYMBOLS);
      const next: MarketData[] = SYMBOLS
        .filter((s) => quotes[s])
        .map((s) => {
          const q = quotes[s];
          return {
            symbol: DISPLAY[s] ?? s,
            price: q.price,
            change: q.price * (q.changePercent / 100),
            changePercent: q.changePercent,
          };
        });
      if (next.length) {
        setMarketData(next);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error("Failed to fetch market data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchMarketData, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatPrice = (symbol: string, price: number) => {
    if (symbol === "EUR/USD") {
      return price.toFixed(4);
    }
    if (symbol === "GOLD") {
      return price.toFixed(2);
    }
    if (price >= 1000) {
      return price.toLocaleString("en-US", { maximumFractionDigits: 0 });
    }
    return price.toFixed(2);
  };

  const getChangeIcon = (change: number) => {
    if (change > 0.1) return <TrendingUp className="w-3 h-3" />;
    if (change < -0.1) return <TrendingDown className="w-3 h-3" />;
    return <Minus className="w-3 h-3" />;
  };

  const getChangeColor = (change: number) => {
    if (change > 0.1) return "text-success";
    if (change < -0.1) return "text-destructive";
    return "text-muted-foreground";
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/30 rounded-lg animate-pulse">
        <RefreshCw className="w-3 h-3 animate-spin text-muted-foreground" />
        <span className="text-xs text-muted-foreground">Loading...</span>
      </div>
    );
  }

  return (
    <div className="hidden xl:flex items-center gap-1 overflow-hidden">
      <AnimatePresence mode="wait">
        {marketData.map((item, index) => (
          <motion.div
            key={item.symbol}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-center gap-2 px-3 py-1.5 bg-muted/30 rounded-lg border border-border/30 hover:bg-muted/50 transition-colors cursor-default"
          >
            <span className="text-xs font-semibold text-foreground/80">
              {item.symbol}
            </span>
            <span className="text-xs font-mono font-medium">
              {formatPrice(item.symbol, item.price)}
            </span>
            <div className={`flex items-center gap-0.5 ${getChangeColor(item.changePercent)}`}>
              {getChangeIcon(item.changePercent)}
              <span className="text-[10px] font-medium">
                {item.changePercent > 0 ? "+" : ""}{item.changePercent.toFixed(2)}%
              </span>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Refresh indicator */}
      <motion.button
        onClick={fetchMarketData}
        className="p-1.5 rounded-md hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
        whileHover={{ rotate: 180 }}
        transition={{ duration: 0.3 }}
        title={lastUpdate ? `Last updated: ${lastUpdate.toLocaleTimeString()}` : "Refresh"}
      >
        <RefreshCw className="w-3 h-3" />
      </motion.button>
    </div>
  );
};
