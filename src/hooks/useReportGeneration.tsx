import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ReportData {
  report: {
    period: { start: string; end: string; type: string };
    summary: Record<string, string>;
    dailyBreakdown: Record<string, number>;
    bestTrades: any[];
    worstTrades: any[];
    accountBalance: number | null;
  };
  coaching: string;
}

export const useReportGeneration = () => {
  const generateReport = useMutation<ReportData, Error, { reportType: string; dateRange?: { start: string; end: string } }>({
    mutationFn: async ({ reportType, dateRange }) => {
      toast.info(`Generating ${reportType} report...`);
      const { data, error } = await supabase.functions.invoke("generate-report", {
        body: { reportType, dateRange },
      });
      if (error) throw error;
      return data as ReportData;
    },
    onSuccess: () => {
      toast.success("Report generated!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to generate report");
    },
  });

  return { generateReport };
};
