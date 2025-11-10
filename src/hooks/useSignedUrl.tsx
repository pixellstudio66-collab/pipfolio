import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useSignedUrl = (filePath: string | null) => {
  const [url, setUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSignedUrl = async () => {
      if (!filePath) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.storage
          .from("strategy-files")
          .createSignedUrl(filePath, 3600); // 1 hour expiry

        if (error) throw error;
        if (data) setUrl(data.signedUrl);
      } catch (error) {
        console.error("Error fetching signed URL:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSignedUrl();
  }, [filePath]);

  return { url, loading };
};
