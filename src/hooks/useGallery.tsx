import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export interface GalleryItem {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  file_url: string;
  thumbnail_url: string | null;
  media_type: "image" | "video";
  tags: string[];
  is_private: boolean;
  views_count: number;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
}

export interface GalleryComment {
  id: string;
  gallery_item_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export function useGallery() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: galleryItems = [], isLoading } = useQuery({
    queryKey: ["gallery-items", session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) return [];
      const { data, error } = await supabase
        .from("gallery_items")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as GalleryItem[];
    },
    enabled: !!session?.user?.id,
  });

  const uploadFile = async (file: File): Promise<string> => {
    if (!session?.user?.id) throw new Error("Not authenticated");
    
    const fileExt = file.name.split(".").pop();
    const fileName = `${session.user.id}/${Date.now()}.${fileExt}`;
    
    const { error } = await supabase.storage
      .from("gallery-media")
      .upload(fileName, file);
    
    if (error) throw error;
    return fileName;
  };

  const getSignedUrl = async (filePath: string): Promise<string> => {
    const { data, error } = await supabase.storage
      .from("gallery-media")
      .createSignedUrl(filePath, 3600);
    
    if (error) throw error;
    return data.signedUrl;
  };

  const createItem = useMutation({
    mutationFn: async (item: {
      title: string;
      description?: string;
      file_url: string;
      thumbnail_url?: string;
      media_type: "image" | "video";
      tags?: string[];
      is_private?: boolean;
    }) => {
      if (!session?.user?.id) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("gallery_items")
        .insert({
          ...item,
          user_id: session.user.id,
          tags: item.tags || [],
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery-items"] });
      toast({ title: "Media uploaded successfully!" });
    },
    onError: (error) => {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    },
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("gallery_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery-items"] });
      toast({ title: "Media deleted" });
    },
  });

  const toggleLike = useMutation({
    mutationFn: async (itemId: string) => {
      if (!session?.user?.id) throw new Error("Not authenticated");
      
      // Check if already liked
      const { data: existingLike } = await supabase
        .from("gallery_likes")
        .select("id")
        .eq("gallery_item_id", itemId)
        .eq("user_id", session.user.id)
        .single();

      if (existingLike) {
        // Unlike
        await supabase.from("gallery_likes").delete().eq("id", existingLike.id);
        // Get current item and decrement
        const { data: item } = await supabase
          .from("gallery_items")
          .select("likes_count")
          .eq("id", itemId)
          .single();
        if (item) {
          await supabase
            .from("gallery_items")
            .update({ likes_count: Math.max(0, (item.likes_count || 0) - 1) })
            .eq("id", itemId);
        }
      } else {
        // Like
        await supabase.from("gallery_likes").insert({
          gallery_item_id: itemId,
          user_id: session.user.id,
        });
        // Get current item and increment
        const { data: item } = await supabase
          .from("gallery_items")
          .select("likes_count")
          .eq("id", itemId)
          .single();
        if (item) {
          await supabase
            .from("gallery_items")
            .update({ likes_count: (item.likes_count || 0) + 1 })
            .eq("id", itemId);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery-items"] });
      queryClient.invalidateQueries({ queryKey: ["gallery-likes"] });
    },
  });

  const { data: userLikes = [] } = useQuery({
    queryKey: ["gallery-likes", session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) return [];
      const { data, error } = await supabase
        .from("gallery_likes")
        .select("gallery_item_id")
        .eq("user_id", session.user.id);
      if (error) throw error;
      return data.map((l) => l.gallery_item_id);
    },
    enabled: !!session?.user?.id,
  });

  const addComment = useMutation({
    mutationFn: async ({ itemId, content }: { itemId: string; content: string }) => {
      if (!session?.user?.id) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("gallery_comments")
        .insert({
          gallery_item_id: itemId,
          user_id: session.user.id,
          content,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery-comments"] });
      queryClient.invalidateQueries({ queryKey: ["gallery-items"] });
    },
  });

  const getComments = async (itemId: string): Promise<GalleryComment[]> => {
    const { data, error } = await supabase
      .from("gallery_comments")
      .select("*")
      .eq("gallery_item_id", itemId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data as GalleryComment[];
  };

  const incrementViews = async (itemId: string) => {
    const { data: item } = await supabase
      .from("gallery_items")
      .select("views_count")
      .eq("id", itemId)
      .single();
    if (item) {
      await supabase
        .from("gallery_items")
        .update({ views_count: (item.views_count || 0) + 1 })
        .eq("id", itemId);
    }
  };

  return {
    galleryItems,
    isLoading,
    uploadFile,
    getSignedUrl,
    createItem,
    deleteItem,
    toggleLike,
    userLikes,
    addComment,
    getComments,
    incrementViews,
  };
}
