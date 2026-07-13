import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { ChartMarkerOverlay } from "./ChartMarkerOverlay";
import { TrendingUp, TrendingDown, ExternalLink, Film } from "lucide-react";

const gradeColor = (g: string | null) => {
  switch (g) {
    case "A+": return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
    case "A": return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "B": return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    case "C": return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "D": return "bg-orange-500/15 text-orange-300 border-orange-500/30";
    case "F": return "bg-red-500/15 text-red-300 border-red-500/30";
    default: return "bg-muted text-muted-foreground border-border";
  }
};

const oneLineVerdict = (t: Trade, pnl: number, isWin: boolean) => {
  if (t.emotion_tag === "revenge") return "Revenge entry detected — pause & review setup rules.";
  if (t.emotion_tag === "fomo") return "FOMO entry — you likely chased. Wait for retest next time.";
  if (t.emotion_tag === "fear" && !isWin) return "Fear cut winner short. Trust the plan; hold to target.";
  if (t.emotion_tag === "greed" && !isWin) return "Held past exit — greed turned a winner into a loser.";
  if (isWin && t.trade_grade && ["A+", "A"].includes(t.trade_grade)) return "Textbook execution — replicate this setup.";
  if (isWin) return `Solid win. ${pnl >= 0 ? "+" : ""}$${pnl.toFixed(0)} banked.`;
  return "Loss within plan. Review chart & note what to fix.";
};

export const JournalTradeCard = ({ trade }: { trade: Trade }) => {
  const m = calculateTradeMetrics(trade);
  const win = m.isWin;

  return (
    <Card className="p-4 hover:border-primary/50 transition-colors group">
      <div className="flex items-start justify-between mb-3 gap-2">
        <div className="min-w-0">
          <h3 className="font-bold text-base truncate">{trade.instrument}</h3>
          <p className="text-xs text-muted-foreground">
            {new Date(trade.entry_date).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })}
            {trade.session_tag && <span className="ml-2 uppercase">· {trade.session_tag}</span>}
          </p>
        </div>
        <div className={`text-right ${win ? "text-emerald-400" : "text-red-400"}`}>
          <div className="flex items-center justify-end gap-1 font-bold">
            {win ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            {win ? "+" : ""}${m.pnlNet.toFixed(2)}
          </div>
          <p className="text-[10px] text-muted-foreground">{m.percentGain.toFixed(2)}%</p>
        </div>
      </div>

      <ChartMarkerOverlay
        path={trade.screenshot_before || trade.screenshot_after}
        entryPrice={Number(trade.entry_price)}
        exitPrice={trade.exit_price != null ? Number(trade.exit_price) : null}
        stopLoss={trade.stop_loss != null ? Number(trade.stop_loss) : null}
        target={trade.target != null ? Number(trade.target) : null}
        direction={trade.position_type}
        className="h-40 w-full object-cover rounded-md"
      />

      <div className="flex flex-wrap gap-1.5 mt-3">
        {trade.trade_grade && (
          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${gradeColor(trade.trade_grade)}`}>
            {trade.trade_grade}
          </span>
        )}
        {m.riskReward != null && (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground">
            {m.riskReward.toFixed(2)}R
          </span>
        )}
        {trade.strategy_tag && (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-primary/10 text-primary truncate max-w-[140px]">
            {trade.strategy_tag}
          </span>
        )}
        {trade.emotion_tag && (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-purple-500/10 text-purple-300 capitalize">
            {trade.emotion_tag}
          </span>
        )}
      </div>

      <p className="mt-3 text-xs text-muted-foreground italic line-clamp-2">
        “{oneLineVerdict(trade, m.pnlNet, win)}”
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          to={`/journal/${trade.id}`}
          className="flex items-center justify-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          Details <ExternalLink className="w-3 h-3" />
        </Link>
        <Link
          to={`/replay/${trade.id}`}
          className="flex items-center justify-center gap-1.5 text-xs font-medium text-purple-300 hover:underline"
        >
          <Film className="w-3 h-3" /> Replay
        </Link>
      </div>
    </Card>
  );
};
