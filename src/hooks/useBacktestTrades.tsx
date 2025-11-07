import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface BacktestTrade {
  id: string;
  backtest_id: string;
  user_id: string;
  trade_date: string;
  symbol: string;
  symbol_category: string | null;
  setup_type: string | null;
  direction: string;
  entry_price: number;
  stop_loss: number | null;
  take_profit: number | null;
  exit_price: number | null;
  position_size: number;
  risk_percent: number | null;
  result: string | null;
  pnl: number | null;
  rr_ratio: number | null;
  notes: string | null;
  screenshot_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface BacktestTradeInput {
  backtest_id: string;
  trade_date: string;
  symbol: string;
  symbol_category?: string;
  setup_type?: string;
  direction: 'buy' | 'sell';
  entry_price: number;
  stop_loss?: number;
  take_profit?: number;
  exit_price?: number;
  position_size: number;
  risk_percent?: number;
  result?: 'win' | 'loss' | 'breakeven';
  notes?: string;
  screenshot_url?: string;
}

export const useBacktestTrades = (backtestId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: trades, isLoading } = useQuery({
    queryKey: ["backtest-trades", backtestId],
    queryFn: async () => {
      let query = supabase
        .from("backtest_trades")
        .select("*")
        .order("trade_date", { ascending: false });

      if (backtestId) {
        query = query.eq("backtest_id", backtestId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as BacktestTrade[];
    },
    enabled: !!backtestId,
  });

  const createTrade = useMutation({
    mutationFn: async (trade: BacktestTradeInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Auto-calculate metrics
      const calculatedTrade = calculateMetrics(trade);

      const { data, error } = await supabase
        .from("backtest_trades")
        .insert([{ ...calculatedTrade, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backtest-trades"] });
      toast({
        title: "Success",
        description: "Trade added successfully",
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

  const updateTrade = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BacktestTrade> & { id: string }) => {
      const calculatedUpdates = calculateMetrics(updates as any);
      
      const { data, error } = await supabase
        .from("backtest_trades")
        .update(calculatedUpdates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backtest-trades"] });
      toast({
        title: "Success",
        description: "Trade updated successfully",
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

  const deleteTrade = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("backtest_trades")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backtest-trades"] });
      toast({
        title: "Success",
        description: "Trade deleted successfully",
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
    trades,
    isLoading,
    createTrade,
    updateTrade,
    deleteTrade,
  };
};

// Helper function to auto-calculate metrics
function calculateMetrics(trade: Partial<BacktestTradeInput>): any {
  const calculated: any = { ...trade };

  if (trade.exit_price && trade.entry_price && trade.position_size) {
    const priceDiff = trade.direction === 'buy' 
      ? trade.exit_price - trade.entry_price
      : trade.entry_price - trade.exit_price;
    
    calculated.pnl = priceDiff * trade.position_size;
    
    // Only auto-calculate result if not manually provided
    if (!trade.result) {
      calculated.result = calculated.pnl > 0 ? 'win' : calculated.pnl < 0 ? 'loss' : 'breakeven';
    }
  }

  if (trade.stop_loss && trade.take_profit && trade.entry_price) {
    const risk = Math.abs(trade.entry_price - trade.stop_loss);
    const reward = Math.abs(trade.take_profit - trade.entry_price);
    calculated.rr_ratio = risk > 0 ? reward / risk : null;
  }

  return calculated;
}
