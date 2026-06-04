import { useEffect, useMemo, useRef, useState } from "react";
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

export const PerformanceShareDialog = ({ open, onOpenChange }: Props) => {
  const { trades } = useTrades();
  const { user } = useAuth();
  const username = (user?.user_metadata as any)?.full_name || user?.email?.split("@")[0] || "Trader";
  const ref = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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
      totalProfit, totalLoss,
      bars,
      winRate: winPct,
      totalTrades: closed.length,
      bestTrade: pnls.length ? Math.max(...pnls) : 0,
      avgTrade: pnls.length ? pnls.reduce((a, b) => a + b, 0) / pnls.length : 0,
    };
  }, [trades, username]);

  useEffect(() => {
    if (!open) return;
    setUrl(null);
    const id = requestAnimationFrame(() => requestAnimationFrame(async () => {
      if (!ref.current) return;
      try { setUrl(await generateTradeImage(ref.current)); }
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
      <DialogContent className="max-w-4xl">
        <DialogHeader><DialogTitle>Performance Overview Card</DialogTitle></DialogHeader>
        <div className="flex justify-center overflow-x-auto py-2">
          <div className="shrink-0"><PerformanceCard ref={ref} data={data} /></div>
        </div>
        <div className="flex gap-2 justify-end pt-2">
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
      </DialogContent>
    </Dialog>
  );
};
