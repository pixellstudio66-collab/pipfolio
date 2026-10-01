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

  const Group = ({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) => (
    <div className="glass-chip p-4 space-y-3">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {icon} {title}
      </div>
      {children}
    </div>
  );
  const Chip = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button data-active={active} onClick={onClick}
      className="glass-chip flex-1 min-w-0 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground">
      {children}
    </button>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass-gloss p-5 sm:p-6"
    >
      <div className="relative flex items-center gap-3 mb-5">
        <span className="grid h-9 w-9 place-items-center rounded-xl glass-chip text-primary"><Target className="w-4 h-4" /></span>
        <div>
          <h3 className="text-base font-semibold text-foreground">Today's Focus</h3>
          <p className="text-xs text-muted-foreground">Set your plan before the first trade</p>
        </div>
      </div>
      <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-3">
        <Group icon={<TrendingUp className="w-3.5 h-3.5" />} title="Market Bias">
          <div className="flex gap-2">
            {biasOptions.map((o) => (
              <Chip key={o.value} active={marketBias === o.value} onClick={() => setMarketBias(o.value)}>
                {o.icon}<span className="truncate">{o.label}</span>
              </Chip>
            ))}
          </div>
        </Group>
        <Group icon={<Clock className="w-3.5 h-3.5" />} title="Session">
          <div className="grid grid-cols-2 gap-2">
            {sessionOptions.map((o) => (
              <Chip key={o.value} active={session === o.value} onClick={() => setSession(o.value)}>{o.label}</Chip>
            ))}
          </div>
        </Group>
        <Group icon={<AlertTriangle className="w-3.5 h-3.5" />} title="High Impact News">
          <div className="flex gap-2">
            <Chip active={hasHighImpactNews} onClick={() => setHasHighImpactNews(true)}>Yes</Chip>
            <Chip active={!hasHighImpactNews} onClick={() => setHasHighImpactNews(false)}>No</Chip>
          </div>
        </Group>
      </div>
    </motion.div>
  );
};
