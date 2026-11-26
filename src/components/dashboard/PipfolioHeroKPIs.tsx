import { motion } from "framer-motion";
import { Activity, Wallet, TrendingUp, Flame, BarChart3, Trophy, DollarSign, Calendar } from "lucide-react";
import { format } from "date-fns";
import type { AdvancedPortfolioMetrics } from "@/utils/advancedMetrics";
import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { ReactNode, useMemo } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const HINTS: Record<string, string> = {
  "Today": "Net result of trades closed today.",
  "Current Balance": "Starting balance plus net journal P&L.",
  "Total P&L": "All closed trades after fees.",
  "Streak": "Consecutive wins or losses from your latest trades.",
  "Profit Factor": "Gross profit divided by gross loss.",
  "Biggest Win": "Your largest single profitable trade.",
  "Best Day": "Your most profitable trading day.",
};

interface Props {
  metrics: AdvancedPortfolioMetrics;
  trades: Trade[];
  startingBalance: number;
}

const fmtMoney = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const HeroCard = ({
  label,
  value,
  sub,
  tone,
  icon,
  size = "lg",
  delay = 0,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  tone: "profit" | "loss" | "neutral" | "accent" | "warn";
  icon: ReactNode;
  size?: "lg" | "md";
  delay?: number;
}) => {
  const toneColor =
    tone === "profit" ? "#10B981" :
    tone === "loss" ? "#EF4444" :
    tone === "accent" ? "#A78BFA" :
    tone === "warn" ? "#F59E0B" : "#E5E7EB";

  return (
    <Tooltip><TooltipTrigger asChild>
    <motion.div
      tabIndex={0}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 28, delay }}
      className="pf-glass-card relative overflow-hidden group"
    >
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ background: `radial-gradient(500px circle at 50% 0%, ${toneColor}14, transparent 60%)` }}
      />
      <div className="relative p-5 sm:p-6">
        <div className="flex items-start justify-between mb-3">
          <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-bold">{label}</span>
          <span className="text-white/40" style={{ color: `${toneColor}CC` }}>{icon}</span>
        </div>
        <div
          className={`kpi-num font-bold tracking-tight whitespace-nowrap overflow-hidden text-ellipsis ${size === "lg" ? "text-2xl sm:text-3xl lg:text-4xl" : "text-xl sm:text-2xl lg:text-3xl"}`}
          style={{ color: toneColor }}
          title={value}
        >
          {value}
        </div>
        {sub && <div className="text-xs text-muted-foreground mt-2">{sub}</div>}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${toneColor}66, transparent)` }} />
    </motion.div>
    </TooltipTrigger>{HINTS[label] && <TooltipContent className="max-w-[260px]">{HINTS[label]}</TooltipContent>}</Tooltip>
  );
};

export const PipfolioHeroKPIs = ({ metrics, trades, startingBalance }: Props) => {
  const stats = useMemo(() => {
    const closed = trades.filter(t => t.exit_price !== null);
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const todayPnL = closed
      .filter(t => t.entry_date === todayStr)
      .reduce((s, t) => s + calculateTradeMetrics(t).pnlNet, 0);

    const currentBalance = startingBalance + metrics.netProfit;

    // Biggest win date
    let biggestWin = 0;
    let biggestWinDate = "";
    let bestDayPnL = 0;
    const dayMap: Record<string, number> = {};
    for (const t of closed) {
      const p = calculateTradeMetrics(t).pnlNet;
      if (p > biggestWin) { biggestWin = p; biggestWinDate = t.entry_date; }
      dayMap[t.entry_date] = (dayMap[t.entry_date] || 0) + p;
    }
    let bestDay = "";
    for (const [d, v] of Object.entries(dayMap)) {
      if (v > bestDayPnL) { bestDayPnL = v; bestDay = d; }
    }

    const openTrades = trades.filter(t => t.exit_price === null).length;

    return {
      todayPnL,
      currentBalance,
      biggestWin,
      biggestWinDate,
      bestDayPnL,
      bestDay,
      openTrades,
    };
  }, [trades, metrics, startingBalance]);

  return (
    <div className="space-y-4">
      {/* Row 1: 3 big hero cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <HeroCard
          label="Today"
          value={`${stats.todayPnL >= 0 ? "+" : ""}${fmtMoney(stats.todayPnL)}`}
          sub={<span className="flex items-center gap-1.5"><Calendar className="w-3 h-3" />{format(new Date(), "EEE, MMM d")}</span>}
          tone={stats.todayPnL >= 0 ? "profit" : "loss"}
          icon={<Activity className="w-4 h-4" />}
          delay={0}
        />
        <HeroCard
          label="Current Balance"
          value={fmtMoney(stats.currentBalance)}
          sub="Live account equity"
          tone="neutral"
          icon={<Wallet className="w-4 h-4" />}
          delay={0.05}
        />
        <HeroCard
          label="Total P&L"
          value={`${metrics.netProfit >= 0 ? "+" : ""}${fmtMoney(metrics.netProfit)}`}
          sub={<span>{metrics.totalTrades} trades · {stats.openTrades} open · {metrics.winRate.toFixed(0)}% win rate</span>}
          tone={metrics.netProfit >= 0 ? "profit" : "loss"}
          icon={<TrendingUp className="w-4 h-4" />}
          delay={0.1}
        />
      </div>

      {/* Row 2: 4 mid cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <HeroCard
          label="Streak"
          value={`${metrics.currentStreak.count} ${metrics.currentStreak.type === "win" ? "wins" : "losses"}`}
          sub={metrics.currentStreak.type === "win" && metrics.currentStreak.count >= 3
            ? <span className="text-orange-400 flex items-center gap-1"><Flame className="w-3 h-3" />You're on fire!</span>
            : "Keep going"}
          tone={metrics.currentStreak.type === "win" ? "profit" : "loss"}
          icon={<Flame className="w-4 h-4" />}
          size="md"
          delay={0.15}
        />
        <HeroCard
          label="Profit Factor"
          value={metrics.profitFactor === Infinity ? "∞" : metrics.profitFactor.toFixed(2)}
          sub={metrics.profitFactor >= 2 ? "✨ Excellent" : metrics.profitFactor >= 1.5 ? "Strong" : metrics.profitFactor >= 1 ? "Profitable" : "Needs work"}
          tone={metrics.profitFactor >= 1.5 ? "profit" : metrics.profitFactor >= 1 ? "neutral" : "loss"}
          icon={<BarChart3 className="w-4 h-4" />}
          size="md"
          delay={0.2}
        />
        <HeroCard
          label="Biggest Win"
          value={`+${fmtMoney(stats.biggestWin)}`}
          sub={stats.biggestWinDate ? `Single trade · ${format(new Date(stats.biggestWinDate), "MMM d")}` : "—"}
          tone="profit"
          icon={<TrendingUp className="w-4 h-4" />}
          size="md"
          delay={0.25}
        />
        <HeroCard
          label="Best Day"
          value={`+${fmtMoney(stats.bestDayPnL)}`}
          sub={stats.bestDay ? format(new Date(stats.bestDay), "MMM d, yyyy") : "—"}
          tone="warn"
          icon={<Trophy className="w-4 h-4" />}
          size="md"
          delay={0.3}
        />
      </div>
    </div>
  );
};
