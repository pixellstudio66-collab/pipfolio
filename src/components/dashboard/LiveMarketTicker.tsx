import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, RefreshCw } from "lucide-react";

interface MarketData {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
}

const SYMBOLS = [
  { id: "bitcoin", symbol: "BTC", displayName: "BTC/USD" },
  { id: "ethereum", symbol: "ETH", displayName: "ETH/USD" },
  { id: "eurusd", symbol: "EUR", displayName: "EUR/USD" },
  { id: "gold", symbol: "XAU", displayName: "GOLD" },
];

// Mock data generator for demo purposes
const generateMockData = (): MarketData[] => {
  const basePrices: Record<string, number> = {
    "BTC/USD": 67500 + (Math.random() - 0.5) * 1000,
    "ETH/USD": 3450 + (Math.random() - 0.5) * 100,
    "EUR/USD": 1.0850 + (Math.random() - 0.5) * 0.01,
    "GOLD": 2340 + (Math.random() - 0.5) * 20,
  };

  return SYMBOLS.map(({ displayName }) => {
    const price = basePrices[displayName];
    const changePercent = (Math.random() - 0.5) * 4;
    const change = price * (changePercent / 100);
    
    return {
      symbol: displayName,
      price,
      change,
      changePercent,
    };
  });
};

export const LiveMarketTicker = () => {
  const [marketData, setMarketData] = useState<MarketData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const fetchMarketData = async () => {
    try {
      // Using mock data for demo - in production, use real API
      // CoinGecko for crypto, Alpha Vantage/Forex API for forex/gold
      const data = generateMockData();
      setMarketData(data);
      setLastUpdate(new Date());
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
