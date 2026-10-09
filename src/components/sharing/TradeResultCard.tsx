import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { TradeShareDialog } from "@/components/TradeShareDialog";

export function TradeResultCard({ trade, username, open, onOpenChange }: {
  trade: Trade; username: string; open: boolean; onOpenChange: (value: boolean) => void;
}) {
  const metrics = calculateTradeMetrics(trade);
  return <TradeShareDialog open={open} onOpenChange={onOpenChange} trade={{
    resourceId: trade.id, date: trade.exit_date || trade.entry_date,
    symbol: trade.instrument, direction: trade.position_type,
    entryPrice: trade.entry_price, exitPrice: trade.exit_price ?? trade.entry_price,
    positionSize: trade.position_size, pnl: metrics.pnlNet,
    pnlPercent: metrics.percentGain, rr: metrics.riskReward, username,
  }} />;
}
