import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

const CARD_WIDTH = 1080;

export const TradeShareDialog = ({ open, onOpenChange, trade, onContinue }: Props) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [scale, setScale] = useState(1);
  const [cardH, setCardH] = useState(0);

  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const w = fitRef.current?.clientWidth ?? CARD_WIDTH;
      const s = Math.min(1, w / CARD_WIDTH);
      setScale(s);
      const h = cardRef.current?.offsetHeight ?? 0;
      setCardH(h * s);
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (fitRef.current) ro.observe(fitRef.current);
    if (cardRef.current) ro.observe(cardRef.current);
    return () => ro.disconnect();
  }, [open, trade]);

  useEffect(() => {
    if (!open || !trade) return;
    setImageUrl(null);
    let cancelled = false;
    const id = requestAnimationFrame(() => requestAnimationFrame(async () => {
      if (!exportRef.current) return;
      try {
        const url = await generateTradeImage(exportRef.current);
        if (cancelled) return;
        setImageUrl(url);
        try { localStorage.setItem("lastTradeImage", url); } catch { void 0; }
      } catch (e) {
        console.error("Card render failed", e);
        toast.error("Could not generate trade card");
      }
    }));
    return () => { cancelled = true; cancelAnimationFrame(id); };
  }, [open, trade]);

  const handleDownload = () => imageUrl && downloadImage(imageUrl, `trade-${trade?.symbol ?? "card"}-${Date.now()}.png`);
  const handleCopy = async () => {
    if (!imageUrl) return;
    try {
      const blob = await (await fetch(imageUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true); toast.success("Image copied"); setTimeout(() => setCopied(false), 1500);
    } catch { toast.error("Clipboard not supported, use Download"); }
  };
  const handleShare = async () => {
    if (!imageUrl) return;
    try {
      const blob = await (await fetch(imageUrl)).blob();
      const file = new File([blob], "trade.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "My Trade" });
      else handleDownload();
    } catch { handleDownload(); }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) onContinue?.(); }}>
      <DialogContent className="w-[min(95vw,1180px)] max-w-[95vw] max-h-[90vh] p-4 sm:p-6 flex flex-col gap-3 overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle>Trade Card</DialogTitle>
        </DialogHeader>

        {/* Action buttons placed above so they are always visible */}
        <div className="flex flex-wrap gap-2 justify-center shrink-0">
          <Button variant="outline" size="sm" onClick={handleCopy} disabled={!imageUrl}>
            {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />} Copy
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare} disabled={!imageUrl}>
            <Share2 className="w-4 h-4 mr-1" /> Share
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={!imageUrl}>
            <Download className="w-4 h-4 mr-1" /> Download
          </Button>
        </div>

        <div className="flex-1 min-h-0 overflow-auto rounded-lg bg-background/40 p-2 sm:p-4">
          <div className="w-full min-h-full flex justify-center">
            {imageUrl ? (
              <img src={imageUrl} alt="Exact downloadable trade card preview" className="block h-auto max-w-full object-contain" draggable={false} />
            ) : trade ? (
              <div ref={fitRef} className="w-full flex justify-center">
              <div style={{ width: CARD_WIDTH * scale, height: cardH || undefined }}>
                <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: CARD_WIDTH }}>
                  <TradeCard ref={cardRef} trade={trade} />
                </div>
              </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-12">Generating preview…</div>
            )}
          </div>
        </div>

        {trade && (
          <div aria-hidden className="pointer-events-none fixed left-[-12000px] top-0 z-[-1]" style={{ width: CARD_WIDTH }}>
            <TradeCard ref={exportRef} trade={trade} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
