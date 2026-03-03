import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export interface ChartLayout {
  id: string;
  name: string;
  layout: string;
  panels: string[];
  chart_theme: string;
  chart_interval: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export function useChartLayouts() {
  const { user } = useAuth();
  const [layouts, setLayouts] = useState<ChartLayout[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLayouts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("chart_layouts")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false });
    if (error) {
      console.error("Error fetching layouts:", error);
    } else {
      setLayouts((data as unknown as ChartLayout[]) || []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchLayouts();
  }, [fetchLayouts]);

  const saveLayout = async (name: string, layout: string, panels: string[], chartTheme: string, chartInterval: string, isDefault = false) => {
    if (!user) return;

    // If setting as default, unset others first
    if (isDefault) {
      await supabase
        .from("chart_layouts")
        .update({ is_default: false } as any)
        .eq("user_id", user.id);
    }

    const { error } = await supabase.from("chart_layouts").insert({
      user_id: user.id,
      name,
      layout,
      panels,
      chart_theme: chartTheme,
      chart_interval: chartInterval,
      is_default: isDefault,
    } as any);

    if (error) {
      toast.error("Failed to save layout");
      console.error(error);
    } else {
      toast.success(`Layout "${name}" saved`);
      fetchLayouts();
    }
  };

  const updateLayout = async (id: string, updates: Partial<Pick<ChartLayout, "name" | "layout" | "panels" | "chart_theme" | "chart_interval" | "is_default">>) => {
    if (!user) return;

    if (updates.is_default) {
      await supabase
        .from("chart_layouts")
        .update({ is_default: false } as any)
        .eq("user_id", user.id);
    }

    const { error } = await supabase
      .from("chart_layouts")
      .update(updates as any)
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      toast.error("Failed to update layout");
    } else {
      toast.success("Layout updated");
      fetchLayouts();
    }
  };

  const deleteLayout = async (id: string) => {
    if (!user) return;
    const { error } = await supabase
      .from("chart_layouts")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      toast.error("Failed to delete layout");
    } else {
      toast.success("Layout deleted");
      fetchLayouts();
    }
  };

  const getDefaultLayout = () => layouts.find((l) => l.is_default);

  return { layouts, loading, saveLayout, updateLayout, deleteLayout, getDefaultLayout, refetch: fetchLayouts };
}
