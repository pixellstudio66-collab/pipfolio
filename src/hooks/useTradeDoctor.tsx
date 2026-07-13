import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface TradeDoctorReport {
  verdict: string;
  why_won: string | null;
  why_lost: string | null;
  mistake: string | null;
  improvement: string;
  score: number;
  tags: string[];
}

export const useTradeDoctor = (tradeId: string | undefined) => {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery<{ doctor: TradeDoctorReport; created_at: string } | null>({
    queryKey: ["trade-doctor", tradeId],
    enabled: !!tradeId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("ai_insights")
        .select("metadata, created_at")
        .eq("insight_type", "trade_doctor")
        .contains("metadata", { trade_id: tradeId })
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      const row = data?.[0];
      if (!row) return null;
      return { doctor: row.metadata?.doctor as TradeDoctorReport, created_at: row.created_at };
    },
  });

  const analyze = useMutation<TradeDoctorReport, Error, void>({
    mutationFn: async () => {
      if (!tradeId) throw new Error("No trade id");
      const { data, error } = await supabase.functions.invoke("trade-doctor", {
        body: { tradeId },
      });
      if (error) throw error;
      return data.doctor as TradeDoctorReport;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trade-doctor", tradeId] });
      toast.success("Trade Doctor review ready");
    },
    onError: (e) => {
      const msg = e.message || "";
      if (msg.includes("429")) toast.error("Rate limit hit — try again in a moment.");
      else if (msg.includes("402")) toast.error("AI credits exhausted.");
      else toast.error(msg || "Failed to generate review");
    },
  });

  return { report: data?.doctor ?? null, generatedAt: data?.created_at ?? null, isLoading, analyze };
};
