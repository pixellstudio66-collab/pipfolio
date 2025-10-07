import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Goal {
  id: string;
  user_id: string;
  goal_type: 'weekly' | 'monthly';
  target_type: 'pnl' | 'rr' | 'win_rate';
  target_value: number;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}

export interface GoalInput {
  goal_type: 'weekly' | 'monthly';
  target_type: 'pnl' | 'rr' | 'win_rate';
  target_value: number;
  start_date: string;
  end_date: string;
}

export const useGoals = () => {
  const queryClient = useQueryClient();

  const { data: goals = [], isLoading } = useQuery<Goal[]>({
    queryKey: ["goals"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("goals")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        toast.error("Failed to load goals");
        throw error;
      }

      return data as Goal[];
    },
  });

  const createGoal = useMutation<Goal, Error, GoalInput>({
    mutationFn: async (goal: GoalInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await (supabase as any)
        .from("goals")
        .insert([{ ...goal, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data as Goal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      toast.success("Goal created successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create goal");
    },
  });

  const deleteGoal = useMutation<void, Error, string>({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("goals")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      toast.success("Goal deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete goal");
    },
  });

  return {
    goals,
    isLoading,
    createGoal,
    deleteGoal,
  };
};
