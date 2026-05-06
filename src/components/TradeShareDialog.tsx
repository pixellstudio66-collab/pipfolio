import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Copy, Share2, Check } from "lucide-react";
import { TradeCard, TradeCardData } from "./TradeCard";
import { generateTradeImage, downloadImage } from "@/utils/generateTradeImage";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trade: TradeCardData | null;
  onContinue?: () => void;
}

export const TradeShareDialog = ({ open, onOpenChange, trade, onContinue }: Props) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !trade) return;
    setImageUrl(null);
    // wait a frame so card is mounted
    const t = setTimeout(async () => {
      if (!cardRef.current) return;
      try {
        const url = await generateTradeImage(cardRef.current);
        setImageUrl(url);
        try {
          localStorage.setItem("lastTradeImage", url);
        } catch {}
      } catch (e) {
        console.error("Card render failed", e);
        toast.error("Could not generate trade card");
      }
    }, 200);
    return () => clearTimeout(t);
  }, [open, trade]);

  const handleDownload = () => {
    if (!imageUrl) return;
    downloadImage(imageUrl, `trade-${trade?.symbol ?? "card"}-${Date.now()}.png`);
  };

  const handleCopy = async () => {
    if (!imageUrl) return;
    try {
      const blob = await (await fetch(imageUrl)).blob();
      // @ts-expect-error - ClipboardItem may not be in TS lib
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true);
      toast.success("Image copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Clipboard not supported, use Download");
    }
  };

  const handleShare = async () => {
    if (!imageUrl) return;
    try {
      const blob = await (await fetch(imageUrl)).blob();
      const file = new File([blob], "trade.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My Trade" });
      } else {
        handleDownload();
      }
    } catch {
      handleDownload();
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) onContinue?.();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Trade Card</DialogTitle>
        </DialogHeader>

        <div className="flex justify-center py-2">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Trade card"
              className="rounded-2xl max-w-full shadow-2xl"
            />
          ) : (
            <div className="text-sm text-muted-foreground py-12">Generating preview…</div>
          )}
        </div>

        {/* Hidden render target — positioned offscreen */}
        <div style={{ position: "fixed", top: -10000, left: -10000, pointerEvents: "none" }}>
          {trade && <TradeCard ref={cardRef} trade={trade} />}
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <Button variant="outline" size="sm" onClick={handleCopy} disabled={!imageUrl}>
            {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
            Copy
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare} disabled={!imageUrl}>
            <Share2 className="w-4 h-4 mr-1" /> Share
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={!imageUrl}>
            <Download className="w-4 h-4 mr-1" /> Download
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
