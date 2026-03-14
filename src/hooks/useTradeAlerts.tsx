import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Alert {
  alert_type: string;
  severity: "info" | "warning" | "critical";
  message: string;
  data?: any;
}

interface AlertSummary {
  dailyPnL: string;
  tradesToday: number;
  closedToday: number;
  consecutiveLosses: number;
  alertCount: number;
  criticalCount: number;
}

interface RuleConfig {
  max_daily_loss_usd?: number;
  max_trades_per_day?: number;
  max_lot_size?: number;
  mandatory_rr_ratio?: number;
  allowed_sessions?: string[];
  blocked_symbols?: string[];
  consecutive_loss_cooloff?: number;
}

const RULES_STORAGE_KEY = "trading-alert-rules";

export const useTradeAlerts = () => {
  const [rules, setRules] = useState<RuleConfig>(() => {
    try {
      const stored = localStorage.getItem(RULES_STORAGE_KEY);
      return stored ? JSON.parse(stored) : {
        max_daily_loss_usd: 500,
        max_trades_per_day: 10,
        max_lot_size: 5,
        mandatory_rr_ratio: 1.5,
        allowed_sessions: [],
        blocked_symbols: [],
        consecutive_loss_cooloff: 3,
      };
    } catch { return {}; }
  });

  const updateRules = (newRules: Partial<RuleConfig>) => {
    const updated = { ...rules, ...newRules };
    setRules(updated);
    localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(updated));
  };

  const { data: alertData, isLoading, refetch } = useQuery({
    queryKey: ["trade-alerts", rules],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("trade-alerts", {
        body: { rules },
      });
      if (error) throw error;
      return data as { alerts: Alert[]; summary: AlertSummary };
    },
    refetchInterval: 60000, // check every minute
    staleTime: 30000,
  });

  return {
    alerts: alertData?.alerts || [],
    summary: alertData?.summary || null,
    isLoading,
    refetch,
    rules,
    updateRules,
  };
};
