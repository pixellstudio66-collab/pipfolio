import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface AIInsight {
  id: string;
  user_id: string;
  insight_type: string;
  content: string;
  metadata: Record<string, any>;
  created_at: string;
  start_date: string | null;
  end_date: string | null;
}

export const useAIInsights = () => {
  const queryClient = useQueryClient();

  const { data: insights = [], isLoading } = useQuery<AIInsight[]>({
    queryKey: ["ai-insights"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("ai_insights")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load AI insights:", error);
        throw error;
      }

      return data as AIInsight[];
    },
  });

  const generateInsight = useMutation<AIInsight, Error, { analysisType: string; timeRange?: { start: string; end: string } }>({
    mutationFn: async ({ analysisType, timeRange }) => {
      toast.info("Generating AI analysis...");

      const { data, error } = await supabase.functions.invoke("analyze-trades", {
        body: { analysisType, timeRange },
      });

      if (error) throw error;
      return data.insight as AIInsight;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-insights"] });
      toast.success("AI analysis completed!");
    },
    onError: (error: Error) => {
      if (error.message.includes("429") || error.message.includes("rate limit")) {
        toast.error("Rate limit exceeded. Please wait a moment and try again.");
      } else if (error.message.includes("402") || error.message.includes("payment")) {
        toast.error("AI credits exhausted. Please add funds to continue.");
      } else {
        toast.error(error.message || "Failed to generate AI analysis");
      }
    },
  });

  const deleteInsight = useMutation<void, Error, string>({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("ai_insights")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-insights"] });
      toast.success("Insight deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete insight");
    },
  });

  return {
    insights,
    isLoading,
    generateInsight,
    deleteInsight,
  };
};
