import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Copy, Share2, Check, Loader2, Link2 } from "lucide-react";
import { TradeCard, type TradeCardData } from "./TradeCard";
import { generateTradeImage, downloadImage } from "@/utils/generateTradeImage";
import { useShareLinks } from "@/hooks/useShareLinks";
import { toast } from "sonner";

interface Props { open: boolean; onOpenChange: (open: boolean) => void; trade: TradeCardData | null; onContinue?: () => void; }
export const TradeShareDialog = ({ open, onOpenChange, trade, onContinue }: Props) => {
  const exportRef = useRef<HTMLDivElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { createLink } = useShareLinks();
  const createRef = useRef(createLink.mutateAsync);
  createRef.current = createLink.mutateAsync;
  const resourceId = trade?.resourceId;
  useEffect(() => {
    setLink(null);
    if (!open || !resourceId) return;
    let cancelled = false;
    createRef.current({ resource_type: "trade", resource_id: resourceId, title: "Pipfolio trade result",
      visibility: "link", permission: "viewer", settings: { showPnl: true, showDates: true, showBalance: false, showNotes: false, showStrategies: false, anonymous: true },
    }).then(value => { if (!cancelled) setLink(`https://pipfolio.lovable.app/shared/trade/${value.token}`); }).catch(() => {});
    return () => { cancelled = true; };
  }, [open, resourceId]);
  const symbol = trade?.symbol, pnl = trade?.pnl, entry = trade?.entryPrice, exit = trade?.exitPrice;
  const size = trade?.positionSize, date = trade?.date, username = trade?.username, direction = trade?.direction;
  useEffect(() => {
    if (!open || !trade) return;
    let cancelled = false;
    setImageUrl(null); setError(false);
    const id = requestAnimationFrame(() => {
      const element = exportRef.current;
      if (!element) return;
      generateTradeImage(element).then(url => { if (!cancelled) setImageUrl(url); }).catch(() => {
        if (!cancelled) { setError(true); toast.error("Could not generate trade image. Please retry."); }
      });
    });
    return () => { cancelled = true; cancelAnimationFrame(id); };
  }, [open, symbol, pnl, entry, exit, size, date, username, direction, link, attempt]);
  const download = () => { if (imageUrl) downloadImage(imageUrl, `pipfolio-${symbol}-trade.png`); };
  const copyLink = async () => {
    if (!link) return;
    try { await navigator.clipboard.writeText(link); setCopied(true); toast.success("Trade link copied"); }
    catch { toast.error("Copy the link shown below instead."); }
  };
  const share = async () => {
    if (!imageUrl || !link) return;
    try {
      const blob = await (await fetch(imageUrl)).blob();
      const file = new File([blob], "pipfolio-trade.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], url: link, title: "Pipfolio trade result" });
      else if (navigator.share) await navigator.share({ url: link, title: "Pipfolio trade result" });
      else { download(); await copyLink(); }
    } catch (e) { if (!(e instanceof Error && e.name === "AbortError")) toast.error("Sharing failed. Use Download or Copy link."); }
  };
  return <Dialog open={open} onOpenChange={value => { onOpenChange(value); if (!value) onContinue?.(); }}>
    <DialogContent className="w-[min(95vw,680px)] max-w-[95vw] max-h-[92vh] p-4 sm:p-6 flex flex-col gap-3 overflow-hidden">
      <DialogHeader><DialogTitle>Share Trade Result</DialogTitle><DialogDescription className="sr-only">Pipfolio trade result image and shareable link</DialogDescription></DialogHeader>
      <div className="flex flex-wrap justify-center gap-2 shrink-0">
        <Button size="sm" variant="outline" onClick={copyLink} disabled={!link}>{copied ? <Check className="w-4 h-4 mr-2" /> : <Link2 className="w-4 h-4 mr-2" />}Copy link</Button>
        <Button size="sm" variant="outline" onClick={share} disabled={!imageUrl || !link}><Share2 className="w-4 h-4 mr-2" />Share</Button>
        <Button size="sm" onClick={download} disabled={!imageUrl}><Download className="w-4 h-4 mr-2" />Download PNG</Button>
      </div>
      <div className="min-h-0 overflow-auto">
        {imageUrl ? <img src={imageUrl} alt="Pipfolio trade result preview" className="block w-full h-auto rounded-lg" /> : <div className="h-64 grid place-items-center text-muted-foreground">{error ? <Button variant="outline" onClick={() => setAttempt(value => value + 1)}>Retry image</Button> : <Loader2 className="w-6 h-6 animate-spin" aria-label="Generating image" />}</div>}
      </div>
      {link && <div className="flex items-center gap-2 min-w-0"><Copy className="w-4 h-4 shrink-0 text-muted-foreground" /><input aria-label="Trade share link" value={link} readOnly className="w-full min-w-0 bg-transparent text-xs text-muted-foreground" onClick={e => e.currentTarget.select()} /></div>}
      {trade && <div aria-hidden className="pointer-events-none fixed left-[-12000px] top-0"><TradeCard ref={exportRef} trade={trade} shareLink={link} /></div>}
    </DialogContent>
  </Dialog>;
};
