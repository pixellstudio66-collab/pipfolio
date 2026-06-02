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
    let cancelled = false;
    // Capture the visible, centered card instead of an off-screen node. Off-screen fixed
    // captures can shift the PNG crop in some browsers/html2canvas versions.
    const firstFrame = requestAnimationFrame(() => {
      requestAnimationFrame(async () => {
      if (!cardRef.current) return;
      try {
        const url = await generateTradeImage(cardRef.current);
        if (cancelled) return;
        setImageUrl(url);
        try {
          localStorage.setItem("lastTradeImage", url);
        } catch (storageError) {
          console.warn("Could not cache trade card image", storageError);
        }
      } catch (e) {
        console.error("Card render failed", e);
        toast.error("Could not generate trade card");
      }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(firstFrame);
    };
  }, [open, trade]);

  const handleDownload = () => {
    if (!imageUrl) return;
    downloadImage(imageUrl, `trade-${trade?.symbol ?? "card"}-${Date.now()}.png`);
  };

  const handleCopy = async () => {
    if (!imageUrl) return;
    try {
      const blob = await (await fetch(imageUrl)).blob();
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
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Trade Card</DialogTitle>
        </DialogHeader>

        <div className="flex justify-center overflow-x-auto py-2">
          {trade ? (
            <div className="shrink-0" aria-label="Trade card preview">
              <TradeCard ref={cardRef} trade={trade} />
            </div>
          ) : (
            <div className="text-sm text-muted-foreground py-12">Generating preview…</div>
          )}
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
