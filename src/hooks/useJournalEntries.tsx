import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface JournalEntry {
  id: string;
  user_id: string;
  entry_date: string;
  content: string;
  attachments: string[];
  created_at: string;
  updated_at: string;
}

export interface JournalEntryInput {
  entry_date: string;
  content: string;
  attachments?: string[];
}

export const useJournalEntries = () => {
  const queryClient = useQueryClient();

  const { data: entries = [], isLoading } = useQuery<JournalEntry[]>({
    queryKey: ["journal-entries"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("journal_entries")
        .select("*")
        .order("entry_date", { ascending: false });

      if (error) {
        toast.error("Failed to load journal entries");
        throw error;
      }

      return data as JournalEntry[];
    },
  });

  const createEntry = useMutation<JournalEntry, Error, JournalEntryInput>({
    mutationFn: async (entry: JournalEntryInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await (supabase as any)
        .from("journal_entries")
        .insert([{ ...entry, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data as JournalEntry;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      toast.success("Journal entry saved successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to save journal entry");
    },
  });

  const updateEntry = useMutation<JournalEntry, Error, Partial<JournalEntryInput> & { id: string }>({
    mutationFn: async ({ id, ...entry }) => {
      const { data, error } = await (supabase as any)
        .from("journal_entries")
        .update(entry)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as JournalEntry;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      toast.success("Journal entry updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update journal entry");
    },
  });

  const deleteEntry = useMutation<void, Error, string>({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("journal_entries")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      toast.success("Journal entry deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete journal entry");
    },
  });

  return {
    entries,
    isLoading,
    createEntry,
    updateEntry,
    deleteEntry,
  };
};
