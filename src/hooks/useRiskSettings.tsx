import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface RiskSettings {
  id: string;
  user_id: string;
  account_balance: number;
  max_risk_per_trade_percent: number;
  daily_loss_limit_percent: number;
  max_position_size_percent: number;
  leverage: number;
  created_at: string;
  updated_at: string;
}

export interface RiskSettingsInput {
  account_balance: number;
  max_risk_per_trade_percent: number;
  daily_loss_limit_percent: number;
  max_position_size_percent: number;
  leverage: number;
}

export const useRiskSettings = () => {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery<RiskSettings | null>({
    queryKey: ["risk-settings"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("risk_settings")
        .select("*")
        .maybeSingle();

      if (error) {
        console.error("Failed to load risk settings:", error);
        return null;
      }

      return data as RiskSettings | null;
    },
  });

  const upsertSettings = useMutation<RiskSettings, Error, RiskSettingsInput>({
    mutationFn: async (input: RiskSettingsInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await (supabase as any)
        .from("risk_settings")
        .upsert({ ...input, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as RiskSettings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["risk-settings"] });
      toast.success("Risk settings saved successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to save risk settings");
    },
  });

  return {
    settings,
    isLoading,
    upsertSettings,
  };
};
