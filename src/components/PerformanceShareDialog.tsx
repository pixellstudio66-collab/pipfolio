import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Copy, Share2, Check } from "lucide-react";
import { PerformanceCard, PerformanceCardData } from "./PerformanceCard";
import { generateTradeImage, downloadImage } from "@/utils/generateTradeImage";
import { useTrades } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Props { open: boolean; onOpenChange: (v: boolean) => void; }

const CARD_WIDTH = 920;

export const PerformanceShareDialog = ({ open, onOpenChange }: Props) => {
  const { trades } = useTrades();
  const { user } = useAuth();
  const metadata = user?.user_metadata as Record<string, unknown> | undefined;
  const fullName = typeof metadata?.full_name === "string" ? metadata.full_name : null;
  const username = fullName || user?.email?.split("@")[0] || "Trader";
  const ref = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [scale, setScale] = useState(1);
  const [cardH, setCardH] = useState(0);

  const data: PerformanceCardData = useMemo(() => {
    const closed = trades.filter((t) => t.exit_price != null);
    const pnls = closed.map((t) => calculateTradeMetrics(t).pnlNet);
    const wins = pnls.filter((p) => p > 0);
    const losses = pnls.filter((p) => p < 0);
    const totalProfit = wins.reduce((a, b) => a + b, 0);
    const totalLoss = losses.reduce((a, b) => a + b, 0);
    const winPct = closed.length ? (wins.length / closed.length) * 100 : 0;
    const bars = pnls.slice(-24);
    return {
      username, rangeLabel: "All Time",
      winPct, lossPct: 100 - winPct,
      totalProfit, totalLoss, bars,
      winRate: winPct,
      totalTrades: closed.length,
      bestTrade: pnls.length ? Math.max(...pnls) : 0,
      avgTrade: pnls.length ? pnls.reduce((a, b) => a + b, 0) / pnls.length : 0,
    };
  }, [trades, username]);

  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const w = fitRef.current?.clientWidth ?? CARD_WIDTH;
      const s = Math.min(1, w / CARD_WIDTH);
      setScale(s);
      const h = ref.current?.offsetHeight ?? 0;
      setCardH(h * s);
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (fitRef.current) ro.observe(fitRef.current);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [open, data]);

  useEffect(() => {
    if (!open) return;
    setUrl(null);
    const id = requestAnimationFrame(() => requestAnimationFrame(async () => {
      if (!exportRef.current) return;
      try { setUrl(await generateTradeImage(exportRef.current)); }
      catch { toast.error("Could not generate card"); }
    }));
    return () => cancelAnimationFrame(id);
  }, [open, data]);

  const onDownload = () => url && downloadImage(url, `performance-${Date.now()}.png`);
  const onCopy = async () => {
    if (!url) return;
    try {
      const blob = await (await fetch(url)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true); toast.success("Copied"); setTimeout(() => setCopied(false), 1500);
    } catch { toast.error("Clipboard not supported"); }
  };
  const onShare = async () => {
    if (!url) return;
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], "performance.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else onDownload();
    } catch { onDownload(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(95vw,980px)] max-w-[95vw] max-h-[90vh] p-4 sm:p-6 flex flex-col gap-3 overflow-hidden">
        <DialogHeader className="shrink-0"><DialogTitle>Performance Overview Card</DialogTitle></DialogHeader>

        <div className="flex flex-wrap gap-2 justify-center shrink-0">
          <Button variant="outline" size="sm" onClick={onCopy} disabled={!url}>
            {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}Copy
          </Button>
          <Button variant="outline" size="sm" onClick={onShare} disabled={!url}>
            <Share2 className="w-4 h-4 mr-1" /> Share
          </Button>
          <Button size="sm" onClick={onDownload} disabled={!url}>
            <Download className="w-4 h-4 mr-1" /> Download
          </Button>
        </div>

        <div className="flex-1 min-h-0 overflow-auto rounded-lg bg-background/40 p-2 sm:p-4">
          <div className="w-full min-h-full flex justify-center">
            {url ? (
              <img src={url} alt="Exact downloadable performance card preview" className="block h-auto max-w-full object-contain" draggable={false} />
            ) : (
              <div ref={fitRef} className="w-full flex justify-center">
                <div style={{ width: CARD_WIDTH * scale, height: cardH || undefined }}>
                  <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: CARD_WIDTH }}>
                    <PerformanceCard ref={ref} data={data} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div aria-hidden className="pointer-events-none fixed left-[-12000px] top-0 z-[-1]" style={{ width: CARD_WIDTH }}>
          <PerformanceCard ref={exportRef} data={data} />
        </div>
      </DialogContent>
    </Dialog>
  );
};
