import { useEffect } from "react";
import { useTrades } from "@/hooks/useTrades";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { toast } from "sonner";
import { format } from "date-fns";

export const DailyLossAlert = () => {
  const { trades } = useTrades();
  const { settings } = useRiskSettings();

  useEffect(() => {
    if (!settings) return;

    const today = format(new Date(), "yyyy-MM-dd");
    const todayTrades = trades.filter(
      (trade) => trade.entry_date === today && trade.exit_price !== null
    );

    let dailyPnL = 0;
    todayTrades.forEach((trade) => {
      const metrics = calculateTradeMetrics(trade);
      dailyPnL += metrics.pnlNet;
    });

    const maxDailyLoss =
      (settings.account_balance * settings.daily_loss_limit_percent) / 100;

    if (dailyPnL < 0 && Math.abs(dailyPnL) >= maxDailyLoss) {
      toast.error(
        `⚠️ Daily loss limit reached! Loss: $${Math.abs(dailyPnL).toFixed(2)} / Limit: $${maxDailyLoss.toFixed(2)}`,
        {
          duration: 10000,
        }
      );
    } else if (dailyPnL < 0 && Math.abs(dailyPnL) >= maxDailyLoss * 0.8) {
      toast.warning(
        `⚠️ Approaching daily loss limit! Loss: $${Math.abs(dailyPnL).toFixed(2)} / Limit: $${maxDailyLoss.toFixed(2)}`,
        {
          duration: 8000,
        }
      );
    }
  }, [trades, settings]);

  return null; // This is a utility component with no UI
};
