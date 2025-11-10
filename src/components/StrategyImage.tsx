import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface StrategyImageProps {
  filePath: string;
  alt: string;
  className?: string;
}

export function StrategyImage({ filePath, alt, className }: StrategyImageProps) {
  const [imageUrl, setImageUrl] = useState<string>("");

  useEffect(() => {
    const fetchSignedUrl = async () => {
      try {
        const { data, error } = await supabase.storage
          .from("strategy-files")
          .createSignedUrl(filePath, 3600); // 1 hour expiry

        if (error) throw error;
        if (data) setImageUrl(data.signedUrl);
      } catch (error) {
        console.error("Error fetching signed URL:", error);
      }
    };

    if (filePath) {
      fetchSignedUrl();
    }
  }, [filePath]);

  if (!imageUrl) {
    return (
      <div className={`bg-muted animate-pulse ${className}`} />
    );
  }

  return (
    <img src={imageUrl} alt={alt} className={className} />
  );
}
