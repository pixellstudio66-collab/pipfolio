import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Trade {
  id: string;
  user_id: string;
  entry_date: string;
  exit_date: string | null;
  entry_time: string | null;
  exit_time: string | null;
  instrument: string;
  position_type: 'long' | 'short' | null;
  entry_price: number;
  exit_price: number | null;
  stop_loss: number | null;
  target: number | null;
  position_size: number;
  fees: number;
  strategy_tag: string | null;
  session_tag: 'asia' | 'london' | 'ny' | 'other' | null;
  market_condition: 'trending' | 'range' | 'news' | 'volatile' | 'calm' | null;
  emotion_tag: 'fear' | 'greed' | 'discipline' | 'revenge' | 'fomo' | 'calm' | 'confident' | null;
  trade_grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' | null;
  screenshot_before: string | null;
  screenshot_after: string | null;
  notes: string | null;
  reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface TradeInput {
  entry_date: string;
  exit_date?: string | null;
  entry_time?: string | null;
  exit_time?: string | null;
  instrument: string;
  position_type?: 'long' | 'short' | null;
  entry_price: number;
  exit_price?: number | null;
  stop_loss?: number | null;
  target?: number | null;
  position_size: number;
  fees?: number;
  strategy_tag?: string | null;
  session_tag?: 'asia' | 'london' | 'ny' | 'other' | null;
  market_condition?: 'trending' | 'range' | 'news' | 'volatile' | 'calm' | null;
  emotion_tag?: 'fear' | 'greed' | 'discipline' | 'revenge' | 'fomo' | 'calm' | 'confident' | null;
  trade_grade?: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' | null;
  screenshot_before?: string | null;
  screenshot_after?: string | null;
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

  const logEvents = async (
    userId: string,
    tradeId: string,
    trade: Partial<Trade & TradeInput>,
    kind: "created" | "updated" | "deleted",
  ) => {
    try {
      // audit event — never blocks the write
      await (supabase as any).from("user_events").insert([{
        user_id: userId,
        trade_id: tradeId,
        event_type: `trade_${kind}`,
        payload: { snapshot: trade },
      }]);

      if (kind === "deleted") return;

      // synthesized executions: entry fill + optional exit fill
      const isLong = (trade.position_type ?? "long") === "long";
      const qty = Number(trade.position_size) || 0;
      const entryPrice = Number(trade.entry_price);
      const entrySide = isLong ? "BUY" : "SELL";
      const exitSide = isLong ? "SELL" : "BUY";

      if (kind === "created" && qty > 0 && Number.isFinite(entryPrice)) {
        const entryTs = trade.entry_time
          ? `${trade.entry_date}T${trade.entry_time}`
          : trade.entry_date;
        const rows: any[] = [{
          user_id: userId,
          trade_id: tradeId,
          side: entrySide,
          qty,
          price: entryPrice,
          fee: 0,
          venue: "manual",
          external_id: `${tradeId}:entry`,
          executed_at: new Date(entryTs as string).toISOString(),
        }];
        if (trade.exit_price != null && Number.isFinite(Number(trade.exit_price))) {
          const exitTs = trade.exit_time && trade.exit_date
            ? `${trade.exit_date}T${trade.exit_time}`
            : trade.exit_date ?? trade.entry_date;
          rows.push({
            user_id: userId,
            trade_id: tradeId,
            side: exitSide,
            qty,
            price: Number(trade.exit_price),
            fee: Number(trade.fees) || 0,
            venue: "manual",
            external_id: `${tradeId}:exit`,
            executed_at: new Date(exitTs as string).toISOString(),
          });
        }
        await (supabase as any).from("executions").insert(rows);
      }
    } catch (err) {
      // event log is best-effort — surface to console only
      console.warn("[event-log] failed", err);
    }
  };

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
      const inserted = data as Trade;
      await logEvents(user.id, inserted.id, { ...trade, ...inserted }, "created");
      return inserted;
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
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await (supabase as any)
        .from("trades")
        .update(trade)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      if (user) await logEvents(user.id, id, trade, "updated");
      return data as Trade;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      toast.success("Trade updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to add trade");
    },
  });

  const deleteTrade = useMutation<void, Error, string>({
    mutationFn: async (id: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) await logEvents(user.id, id, {}, "deleted");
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
