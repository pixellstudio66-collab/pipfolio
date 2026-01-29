import { useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, Clock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

type MarketBias = "bullish" | "bearish" | "neutral";
type TradingSession = "london" | "ny" | "asia" | "other";

export const TodayFocusBlock = () => {
  const [marketBias, setMarketBias] = useState<MarketBias>("neutral");
  const [session, setSession] = useState<TradingSession>("london");
  const [hasHighImpactNews, setHasHighImpactNews] = useState(false);

  const biasOptions: { value: MarketBias; icon: React.ReactNode; label: string; color: string }[] = [
    { value: "bullish", icon: <TrendingUp className="w-4 h-4" />, label: "Bullish", color: "bg-success/20 text-success border-success/30" },
    { value: "bearish", icon: <TrendingDown className="w-4 h-4" />, label: "Bearish", color: "bg-destructive/20 text-destructive border-destructive/30" },
    { value: "neutral", icon: <Minus className="w-4 h-4" />, label: "Neutral", color: "bg-muted text-muted-foreground border-border" },
  ];

  const sessionOptions: { value: TradingSession; label: string; time: string }[] = [
    { value: "asia", label: "Asia", time: "00:00 - 09:00" },
    { value: "london", label: "London", time: "08:00 - 17:00" },
    { value: "ny", label: "New York", time: "13:00 - 22:00" },
    { value: "other", label: "Off Hours", time: "—" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-6"
    >
      <div className="flex items-center gap-2 mb-5">
        <div className="w-1 h-5 bg-primary rounded-full" />
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Today's Focus</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Market Bias */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <span>🧠</span> Market Bias
          </label>
          <div className="flex gap-2">
            {biasOptions.map((option) => (
              <Button
                key={option.value}
                variant="outline"
                size="sm"
                onClick={() => setMarketBias(option.value)}
                className={`flex-1 gap-1 transition-all ${
                  marketBias === option.value
                    ? option.color
                    : "opacity-60 hover:opacity-100"
                }`}
              >
                {option.icon}
                <span className="hidden sm:inline">{option.label}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Session */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Clock className="w-4 h-4" /> Session
          </label>
          <div className="flex flex-wrap gap-2">
            {sessionOptions.map((option) => (
              <Button
                key={option.value}
                variant="outline"
                size="sm"
                onClick={() => setSession(option.value)}
                className={`transition-all ${
                  session === option.value
                    ? "bg-primary/20 text-primary border-primary/30"
                    : "opacity-60 hover:opacity-100"
                }`}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        {/* High Impact News */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <AlertTriangle className="w-4 h-4" /> High Impact News
          </label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHasHighImpactNews(true)}
              className={`flex-1 transition-all ${
                hasHighImpactNews
                  ? "bg-destructive/20 text-destructive border-destructive/30"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              ⚠️ Yes
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHasHighImpactNews(false)}
              className={`flex-1 transition-all ${
                !hasHighImpactNews
                  ? "bg-success/20 text-success border-success/30"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              ✅ No
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
