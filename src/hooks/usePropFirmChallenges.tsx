import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface PropFirmChallenge {
  id: string;
  user_id: string;
  name: string;
  firm: string | null;
  account_size: number;
  phase: string;
  profit_target_pct: number;
  max_daily_dd_pct: number;
  max_total_dd_pct: number;
  current_balance: number;
  start_date: string | null;
  end_date: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type PropFirmInput = Omit<PropFirmChallenge, "id" | "user_id" | "created_at" | "updated_at">;

export const usePropFirmChallenges = () => {
  const qc = useQueryClient();
  const { data: challenges = [], isLoading } = useQuery<PropFirmChallenge[]>({
    queryKey: ["prop-firm-challenges"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("prop_firm_challenges")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as PropFirmChallenge[];
    },
  });

  const create = useMutation({
    mutationFn: async (input: PropFirmInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await (supabase as any)
        .from("prop_firm_challenges")
        .insert([{ ...input, user_id: user.id }])
        .select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["prop-firm-challenges"] }); toast.success("Challenge added"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...rest }: Partial<PropFirmChallenge> & { id: string }) => {
      const { error } = await (supabase as any).from("prop_firm_challenges").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["prop-firm-challenges"] }); toast.success("Updated"); },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("prop_firm_challenges").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["prop-firm-challenges"] }); toast.success("Removed"); },
  });

  return { challenges, isLoading, create, update, remove };
};
