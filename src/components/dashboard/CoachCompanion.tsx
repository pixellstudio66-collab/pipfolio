import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { JellyBlobMascot, BlobSpeech, type JellyBlobMood } from "feral-blob";
import "feral-blob/blob.css";
import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";


interface Props {
  trades: Trade[];
}

/** Premium AI-companion strip for the dashboard: mascot reacts to the current P&L state. */
export const CoachCompanion = ({ trades }: Props) => {
  const [poked, setPoked] = useState(false);

  const { mood, headline, detail } = useMemo(() => {
    const closed = trades.filter((t) => t.exit_price !== null);
    const pnl = closed.reduce((s, t) => s + calculateTradeMetrics(t).pnlNet, 0);
    const wins = closed.filter((t) => calculateTradeMetrics(t).pnlNet > 0).length;
    const wr = closed.length ? (wins / closed.length) * 100 : 0;

    if (!closed.length)
      return { mood: "hmm" as JellyBlobMood, headline: "No closed trades yet", detail: "Log or sync a trade and I'll start reading your behaviour." };
    if (pnl < 0)
      return { mood: "sad" as JellyBlobMood, headline: "You're in drawdown", detail: `Net ${pnl.toFixed(2)} across ${closed.length} trades. Cut size, protect the curve.` };
    if (wr >= 60)
      return { mood: "happy" as JellyBlobMood, headline: "Your edge is holding", detail: `${wr.toFixed(1)}% win rate over ${closed.length} trades. Keep the process identical.` };
    return { mood: "neutral" as JellyBlobMood, headline: "Steady, not spectacular", detail: `${wr.toFixed(1)}% win rate. Focus on A+ setups only this week.` };
  }, [trades]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-card/50 backdrop-blur-xl p-5 flex flex-col sm:flex-row items-center gap-5"
    >
      <div className="absolute -left-16 -top-16 w-56 h-56 bg-primary/20 blur-[80px] rounded-full pointer-events-none" />
      <div className="relative flex flex-col items-center gap-1 shrink-0">
        <BlobSpeech mood={poked ? "angry" : mood} messages={{ angry: "Hey! Focus on the charts." }} />
        <div className="w-32 [&>svg]:w-full [&>svg]:h-auto">
          <JellyBlobMascot mood={poked ? "angry" : mood} onOverpoke={() => setPoked(true)} />
        </div>
      </div>
      <div className="relative text-center sm:text-left">
        <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70">AI companion</p>
        <h3 className="text-lg font-semibold mt-1">{headline}</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-xl">{detail}</p>
      </div>
    </motion.div>
  );
};
