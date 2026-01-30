import { useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, Clock, AlertTriangle, Target } from "lucide-react";

type MarketBias = "bullish" | "bearish" | "neutral";
type TradingSession = "london" | "ny" | "asia" | "other";

export const TodayFocusBlock = () => {
  const [marketBias, setMarketBias] = useState<MarketBias>("neutral");
  const [session, setSession] = useState<TradingSession>("london");
  const [hasHighImpactNews, setHasHighImpactNews] = useState(false);

  const biasOptions: { value: MarketBias; icon: React.ReactNode; label: string }[] = [
    { value: "bullish", icon: <TrendingUp className="w-3.5 h-3.5" />, label: "Bullish" },
    { value: "bearish", icon: <TrendingDown className="w-3.5 h-3.5" />, label: "Bearish" },
    { value: "neutral", icon: <Minus className="w-3.5 h-3.5" />, label: "Neutral" },
  ];

  const sessionOptions: { value: TradingSession; label: string; time: string }[] = [
    { value: "asia", label: "Asia", time: "00:00 - 09:00" },
    { value: "london", label: "London", time: "08:00 - 17:00" },
    { value: "ny", label: "New York", time: "13:00 - 22:00" },
    { value: "other", label: "Off Hours", time: "—" },
  ];

  const getBiasStyles = (value: MarketBias, isActive: boolean) => {
    if (!isActive) return "text-muted-foreground hover:bg-muted/50 hover:text-foreground border-transparent";
    switch (value) {
      case "bullish":
        return "bg-success/15 text-success border-success/30";
      case "bearish":
        return "bg-destructive/15 text-destructive border-destructive/30";
      default:
        return "bg-muted text-foreground border-border/50";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="notion-card-elevated p-6"
    >
      {/* Section Header */}
      <div className="notion-section-header">
        <div className="notion-section-indicator bg-accent" />
        <Target className="w-4 h-4 text-muted-foreground/70" />
        <h3 className="notion-section-title">Today's Focus</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Market Bias */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground/90">
            <span className="text-base">🧠</span> Market Bias
          </label>
          <div className="flex gap-2">
            {biasOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setMarketBias(option.value)}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-all duration-200 ${getBiasStyles(option.value, marketBias === option.value)}`}
              >
                {option.icon}
                <span className="hidden sm:inline">{option.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Session */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground/90">
            <Clock className="w-4 h-4 text-muted-foreground" /> Session
          </label>
          <div className="flex flex-wrap gap-2">
            {sessionOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setSession(option.value)}
                className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all duration-200 ${
                  session === option.value
                    ? "bg-primary/15 text-primary border-primary/30"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border-transparent"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* High Impact News */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground/90">
            <AlertTriangle className="w-4 h-4 text-muted-foreground" /> High Impact News
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setHasHighImpactNews(true)}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-all duration-200 ${
                hasHighImpactNews
                  ? "bg-destructive/15 text-destructive border-destructive/30"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border-transparent"
              }`}
            >
              ⚠️ Yes
            </button>
            <button
              onClick={() => setHasHighImpactNews(false)}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-all duration-200 ${
                !hasHighImpactNews
                  ? "bg-success/15 text-success border-success/30"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border-transparent"
              }`}
            >
              ✅ No
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
