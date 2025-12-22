import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Play } from "lucide-react";

interface StrategyVideoProps {
  filePath: string;
  className?: string;
  preview?: boolean;
}

export function StrategyVideo({ filePath, className, preview = false }: StrategyVideoProps) {
  const [videoUrl, setVideoUrl] = useState<string>("");

  useEffect(() => {
    const fetchSignedUrl = async () => {
      try {
        const { data, error } = await supabase.storage
          .from("strategy-files")
          .createSignedUrl(filePath, 3600); // 1 hour expiry

        if (error) throw error;
        if (data) setVideoUrl(data.signedUrl);
      } catch (error) {
        console.error("Error fetching signed URL:", error);
      }
    };

    if (filePath) {
      fetchSignedUrl();
    }
  }, [filePath]);

  if (!videoUrl) {
    return (
      <div className={`bg-muted animate-pulse flex items-center justify-center ${className}`}>
        <Play className="w-8 h-8 text-muted-foreground" />
      </div>
    );
  }

  if (preview) {
    return (
      <div className={`relative ${className}`}>
        <video
          src={videoUrl}
          className="w-full h-full object-cover"
          muted
          playsInline
          onMouseEnter={(e) => e.currentTarget.play()}
          onMouseLeave={(e) => {
            e.currentTarget.pause();
            e.currentTarget.currentTime = 0;
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="p-3 bg-black/50 rounded-full">
            <Play className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <video
      src={videoUrl}
      className={className}
      controls
      playsInline
    />
  );
}
