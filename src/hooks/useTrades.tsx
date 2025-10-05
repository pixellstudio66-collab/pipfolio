import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Trade {
  id: string;
  user_id: string;
  entry_date: string;
  exit_date: string | null;
  instrument: string;
  entry_price: number;
  exit_price: number | null;
  position_size: number;
  notes: string | null;
  reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface TradeInput {
  entry_date: string;
  exit_date?: string | null;
  instrument: string;
  entry_price: number;
  exit_price?: number | null;
  position_size: number;
  notes?: string | null;
  reason?: string | null;
}

export const useTrades = (filters?: { startDate?: string; endDate?: string; instrument?: string }) => {
  const queryClient = useQueryClient();

  const { data: trades = [], isLoading } = useQuery<Trade[]>({
    queryKey: ["trades", filters],
    queryFn: async () => {
      let query = (supabase as any)
        .from("trades")
        .select("*")
        .order("entry_date", { ascending: false });

      if (filters?.startDate) {
        query = query.gte("entry_date", filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte("entry_date", filters.endDate);
      }
      if (filters?.instrument) {
        query = query.ilike("instrument", `%${filters.instrument}%`);
      }

      const { data, error } = await query;

      if (error) {
        toast.error("Failed to load trades");
        throw error;
      }

      return data as Trade[];
    },
  });

  const createTrade = useMutation<Trade, Error, TradeInput>({
    mutationFn: async (trade: TradeInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await (supabase as any)
        .from("trades")
        .insert([{ ...trade, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data as Trade;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      toast.success("Trade added successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to add trade");
    },
  });

  const updateTrade = useMutation<Trade, Error, Partial<TradeInput> & { id: string }>({
    mutationFn: async ({ id, ...trade }) => {
      const { data, error } = await (supabase as any)
        .from("trades")
        .update(trade)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Trade;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      toast.success("Trade updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update trade");
    },
  });

  const deleteTrade = useMutation<void, Error, string>({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("trades")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      toast.success("Trade deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete trade");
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
