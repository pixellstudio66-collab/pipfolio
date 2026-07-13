import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ImageIcon } from "lucide-react";

interface Props {
  path: string | null | undefined;
  alt?: string;
  className?: string;
}

/** Renders a private trade-screenshots image via signed URL. */
export const TradeScreenshot = ({ path, alt = "Trade chart", className }: Props) => {
  const [url, setUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!path) { setLoading(false); return; }
    setLoading(true);
    supabase.storage
      .from("trade-screenshots")
      .createSignedUrl(path, 3600)
      .then(({ data }) => {
        if (!cancelled && data?.signedUrl) setUrl(data.signedUrl);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [path]);

  if (!path) return null;
  if (loading) {
    return (
      <div className={`bg-muted/40 rounded-lg flex items-center justify-center animate-pulse ${className || "h-48"}`}>
        <ImageIcon className="w-6 h-6 text-muted-foreground/40" />
      </div>
    );
  }
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block">
      <img src={url} alt={alt} className={`rounded-lg border border-border object-cover w-full ${className || "max-h-96"}`} />
    </a>
  );
};
