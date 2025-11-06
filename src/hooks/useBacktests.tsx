import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface Backtest {
  id: string;
  user_id: string;
  name: string;
  strategy_name: string | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BacktestInput {
  name: string;
  strategy_name?: string;
  start_date?: string;
  end_date?: string;
  notes?: string;
}

export const useBacktests = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: backtests, isLoading } = useQuery({
    queryKey: ["backtests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backtests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Backtest[];
    },
  });

  const createBacktest = useMutation({
    mutationFn: async (backtest: BacktestInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("backtests")
        .insert([{ ...backtest, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backtests"] });
      toast({
        title: "Success",
        description: "Backtest session created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateBacktest = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Backtest> & { id: string }) => {
      const { data, error } = await supabase
        .from("backtests")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backtests"] });
      toast({
        title: "Success",
        description: "Backtest session updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteBacktest = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("backtests")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backtests"] });
      queryClient.invalidateQueries({ queryKey: ["backtest-trades"] });
      toast({
        title: "Success",
        description: "Backtest session deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    backtests,
    isLoading,
    createBacktest,
    updateBacktest,
    deleteBacktest,
  };
};
