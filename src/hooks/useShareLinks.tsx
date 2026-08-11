import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type ShareResourceType =
  | "trade" | "calendar" | "equity" | "analytics" | "dashboard" | "journal" | "strategy" | "progress";

export type ShareVisibility = "private" | "link" | "public";
export type SharePermission = "viewer" | "commenter" | "editor";

export interface ShareSettings {
  showPnl?: boolean;
  showBalance?: boolean;
  showTradeCount?: boolean;
  showStrategies?: boolean;
  showNotes?: boolean;
  showDrawdown?: boolean;
  showDates?: boolean;
  anonymous?: boolean;
  percentOnly?: boolean;
}

export interface ShareLink {
  id: string;
  user_id: string;
  resource_type: ShareResourceType;
  resource_id: string | null;
  token: string;
  title: string | null;
  settings: ShareSettings;
  visibility: ShareVisibility;
  permission: SharePermission;
  password_hash: string | null;
  expires_at: string | null;
  revoked: boolean;
  views_count: number;
  created_at: string;
  updated_at: string;
}

export const sharePath = (l: Pick<ShareLink, "resource_type" | "token">) =>
  `/shared/${l.resource_type}/${l.token}`;

export const shareUrl = (l: Pick<ShareLink, "resource_type" | "token">) =>
  `${window.location.origin}${sharePath(l)}`;

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export const useShareLinks = () => {
  const qc = useQueryClient();

  const { data: links = [], isLoading, error, refetch } = useQuery<ShareLink[]>({
    queryKey: ["share_links"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      const { data, error } = await supabase
        .from("share_links")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ShareLink[];
    },
  });

  const createLink = useMutation({
    mutationFn: async (input: {
      resource_type: ShareResourceType;
      resource_id?: string | null;
      title?: string;
      settings?: ShareSettings;
      visibility?: ShareVisibility;
      permission?: SharePermission;
      password?: string;
      expires_at?: string | null;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("You need to be signed in to share.");
      const password_hash = input.password ? await sha256(input.password) : null;
      const { data, error } = await supabase
        .from("share_links")
        .insert([{
          user_id: user.id,
          resource_type: input.resource_type,
          resource_id: input.resource_id ?? null,
          title: input.title ?? null,
          settings: (input.settings ?? {}) as never,
          visibility: input.visibility ?? "link",
          permission: input.permission ?? "viewer",
          password_hash,
          expires_at: input.expires_at ?? null,
        }])
        .select()
        .single();
      if (error) throw error;
      return data as unknown as ShareLink;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["share_links"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const updateLink = useMutation({
    mutationFn: async ({ id, ...patch }: Partial<ShareLink> & { id: string }) => {
      const { error } = await supabase.from("share_links").update(patch as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["share_links"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteLink = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("share_links").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["share_links"] });
      toast.success("Share link deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { links, isLoading, error, refetch, createLink, updateLink, deleteLink };
};
