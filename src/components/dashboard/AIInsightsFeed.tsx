import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { TrendingUp, TrendingDown, AlertTriangle, Sparkles, Info } from "lucide-react";
import type { Trade } from "@/hooks/useTrades";
import { computeInsights, type Insight } from "@/utils/insightsFeed";
import { cn } from "@/lib/utils";

const severityStyles: Record<Insight["severity"], { icon: any; badge: string; text: string; ring: string }> = {
  positive: { icon: TrendingUp, badge: "bg-emerald-500/15 text-emerald-400", text: "text-emerald-400", ring: "ring-emerald-500/30" },
  negative: { icon: TrendingDown, badge: "bg-red-500/15 text-red-400", text: "text-red-400", ring: "ring-red-500/30" },
  warning:  { icon: AlertTriangle, badge: "bg-amber-500/15 text-amber-400", text: "text-amber-400", ring: "ring-amber-500/30" },
  neutral:  { icon: Info, badge: "bg-white/10 text-white/60", text: "text-white/70", ring: "ring-white/10" },
};

interface Props { trades: Trade[] }

export function AIInsightsFeed({ trades }: Props) {
  const insights = useMemo(() => computeInsights(trades, 10), [trades]);
  const [i, setI] = useState(0);

  useEffect(() => {
    if (insights.length <= 1) return;
    const t = setInterval(() => setI((n) => (n + 1) % insights.length), 5500);
    return () => clearInterval(t);
  }, [insights.length]);

  const current = insights[i];
  if (!current) return null;
  const style = severityStyles[current.severity];
  const Icon = style.icon;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 via-white/[0.02] to-transparent backdrop-blur-xl">
      <div className="absolute inset-0 opacity-40 pointer-events-none">
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />
      </div>
      <div className="relative p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center shadow-lg shadow-primary/25">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40">AI Insights Feed</div>
              <div className="text-sm font-semibold text-white/90">Live discoveries from your history</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {insights.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setI(idx)}
                className={cn(
                  "h-1 rounded-full transition-all",
                  idx === i ? "w-6 bg-primary" : "w-1.5 bg-white/20 hover:bg-white/40"
                )}
                aria-label={`Insight ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id + i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className={cn("flex items-start gap-4 rounded-xl bg-black/20 ring-1 p-4", style.ring)}
          >
            <div className={cn("shrink-0 h-10 w-10 rounded-lg flex items-center justify-center", style.badge)}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base sm:text-lg font-semibold text-white/95 leading-snug">
                {current.headline}
              </p>
              {current.detail && (
                <p className="text-xs sm:text-sm text-white/50 mt-1">{current.detail}</p>
              )}
            </div>
            {current.metric && (
              <div className={cn("shrink-0 text-right font-mono text-lg font-bold tabular-nums", style.text)}>
                {current.metric}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
