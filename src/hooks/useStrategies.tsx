import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface Strategy {
  id: string;
  user_id: string;
  title: string;
  content: string | null;
  type: "image" | "pdf" | "note" | "video";
  file_url: string | null;
  thumbnail_url: string | null;
  tags: string[];
  category: string | null;
  is_favorite: boolean;
  folder_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StrategyInput {
  title: string;
  content?: string;
  type: "image" | "pdf" | "note" | "video";
  file_url?: string;
  thumbnail_url?: string;
  tags?: string[];
  category?: string;
  is_favorite?: boolean;
  folder_id?: string | null;
}

export const useStrategies = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: strategies = [], isLoading } = useQuery({
    queryKey: ["strategies"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("strategies")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Strategy[];
    },
  });

  const createStrategy = useMutation({
    mutationFn: async (strategy: StrategyInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("strategies")
        .insert({
          ...strategy,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategies"] });
      toast({
        title: "Success",
        description: "Strategy created successfully",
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

  const updateStrategy = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<StrategyInput> }) => {
      const { error } = await supabase
        .from("strategies")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategies"] });
      toast({
        title: "Success",
        description: "Strategy updated successfully",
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

  const deleteStrategy = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("strategies")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategies"] });
      toast({
        title: "Success",
        description: "Strategy deleted successfully",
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

  const uploadFile = async (file: File): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const fileExt = file.name.split(".").pop();
    const fileName = `${user.id}/${Math.random()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("strategy-files")
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    // For private buckets, we need to return the path and fetch signed URLs when displaying
    return fileName;
  };

  return {
    strategies,
    isLoading,
    createStrategy,
    updateStrategy,
    deleteStrategy,
    uploadFile,
  };
};
