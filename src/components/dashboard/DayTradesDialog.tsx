import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { TradeScreenshot } from "@/components/TradeScreenshot";
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  date: Date | null;
  trades: Trade[];
}

export const DayTradesDialog = ({ open, onOpenChange, date, trades }: Props) => {
  if (!date) return null;
  const dayKey = date.toISOString().slice(0, 10);
  const dayTrades = trades.filter(t => t.entry_date === dayKey);
  const total = dayTrades.reduce((s, t) => s + (t.exit_price ? calculateTradeMetrics(t).pnlNet : 0), 0);
  const wins = dayTrades.filter(t => t.exit_price && calculateTradeMetrics(t).pnlNet > 0).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-4">
            <span>{format(date, "EEEE, MMMM d, yyyy")}</span>
            <span className={`text-lg font-bold ${total >= 0 ? "text-success" : "text-destructive"}`}>
              {total >= 0 ? "+" : "-"}${Math.abs(total).toFixed(2)}
            </span>
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            {dayTrades.length} trade{dayTrades.length !== 1 ? "s" : ""} · {wins} winner{wins !== 1 ? "s" : ""}
          </p>
        </DialogHeader>

        {dayTrades.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">No trades on this day.</div>
        ) : (
          <div className="space-y-4">
            {dayTrades.map((t) => {
              const m = t.exit_price ? calculateTradeMetrics(t) : null;
              const pnl = m?.pnlNet ?? 0;
              return (
                <div key={t.id} className="rounded-xl border border-border bg-card/50 p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-lg font-semibold">{t.instrument}</h4>
                        {t.position_type && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider ${t.position_type === "long" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
                            {t.position_type}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.entry_time || "--"} → {t.exit_time || "open"}
                        {t.strategy_tag ? ` · ${t.strategy_tag}` : ""}
                      </p>
                    </div>
                    <div className={`flex items-center gap-1 font-semibold ${pnl >= 0 ? "text-success" : "text-destructive"}`}>
                      {pnl >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      {t.exit_price ? `${pnl >= 0 ? "+" : "-"}$${Math.abs(pnl).toFixed(2)}` : "Open"}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-3">
                    <div><div className="text-muted-foreground">Entry</div><div className="font-medium">${Number(t.entry_price).toFixed(2)}</div></div>
                    <div><div className="text-muted-foreground">Exit</div><div className="font-medium">{t.exit_price ? `$${Number(t.exit_price).toFixed(2)}` : "—"}</div></div>
                    <div><div className="text-muted-foreground">Size</div><div className="font-medium">{Number(t.position_size).toFixed(2)}</div></div>
                    <div><div className="text-muted-foreground">R:R</div><div className="font-medium">{m?.riskReward ? m.riskReward.toFixed(2) : "—"}</div></div>
                  </div>

                  {(t.screenshot_before || t.screenshot_after) && (
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      {t.screenshot_before && (
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Before</p>
                          <TradeScreenshot path={t.screenshot_before} className="h-32 object-cover" />
                        </div>
                      )}
                      {t.screenshot_after && (
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">After</p>
                          <TradeScreenshot path={t.screenshot_after} className="h-32 object-cover" />
                        </div>
                      )}
                    </div>
                  )}

                  {t.notes && <p className="text-xs bg-muted/40 p-2 rounded-md mb-3 line-clamp-3">{t.notes}</p>}

                  <div className="flex gap-2 justify-end">
                    <Link to={`/journal/${t.id}`}>
                      <Button variant="outline" size="sm">Certificate</Button>
                    </Link>
                    <Link to={`/journal/edit/${t.id}`}>
                      <Button size="sm">
                        Open Trade <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
