import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import { QRCodeSVG } from "qrcode.react";
import { Download, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

const SITE = "https://pipfolio.lovable.app";

function category(sym: string) {
  const s = sym.toUpperCase();
  if (/BTC|ETH|SOL|USDT/.test(s)) return "Crypto";
  if (/XAU|XAG|WTI|OIL|BRENT/.test(s)) return "Commodities";
  if (/US30|NAS|SPX|DAX|GER|US100|US500/.test(s)) return "Indices";
  if (/^[A-Z]{6}$/.test(s)) return "Forex";
  return "Market";
}

export function TradeResultCard({ trade, username, open, onOpenChange }: {
  trade: Trade; username: string; open: boolean; onOpenChange: (v: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const m = calculateTradeMetrics(trade);
  const win = m.pnlNet >= 0;
  const date = new Date(`${trade.exit_date || trade.entry_date}T${trade.exit_time || trade.entry_time || "00:00"}`);

  const render = async () => {
    if (!ref.current) return null;
    const canvas = await html2canvas(ref.current, { backgroundColor: null, scale: 2 });
    return new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  };

  const download = async () => {
    setBusy(true);
    try {
      const blob = await render();
      if (!blob) throw new Error("Could not create image");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${trade.instrument}-trade.png`;
      a.click();
    } catch (e: any) { toast.error(e.message || "Export failed"); } finally { setBusy(false); }
  };

  const share = async () => {
    setBusy(true);
    try {
      const blob = await render();
      if (!blob) throw new Error("Could not create image");
      const file = new File([blob], `${trade.instrument}-trade.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "My trade" });
      else { await download(); toast.info("Sharing isn't supported here — image downloaded instead."); }
    } catch (e: any) { if (e?.name !== "AbortError") toast.error(e.message || "Share failed"); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border-border">
        <DialogHeader><DialogTitle>Share Trade Result</DialogTitle></DialogHeader>
        <div ref={ref} className="tj-cert rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl grid place-items-center font-bold text-success bg-success/10 border border-success/30">
                {username.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="font-semibold text-foreground">{username}</div>
                <div className="text-xs text-muted-foreground">{date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</div>
              </div>
            </div>
            <div className="h-12 w-12 rounded-xl grid place-items-center font-black text-primary-foreground bg-primary">TJ</div>
          </div>
          <div className="h-px bg-border" />
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-3xl font-bold text-foreground">{trade.instrument}</span>
            <span className="text-[10px] tracking-widest uppercase px-2 py-1 rounded-md border border-border text-muted-foreground">{category(trade.instrument)}</span>
          </div>
          <div className="flex gap-2">
            <span className={`text-xs font-bold px-2 py-1 rounded-md ${trade.position_type === "short" ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success"}`}>
              {(trade.position_type || "long").toUpperCase()}
            </span>
            {(trade as any).magic_number && <span className="text-xs px-2 py-1 rounded-md border border-border text-muted-foreground">MT5: {(trade as any).magic_number}</span>}
          </div>
          <div>
            <div className="text-xs tracking-widest uppercase text-muted-foreground">Profit / Loss</div>
            <div className={`text-5xl font-bold tabular-nums ${win ? "text-success" : "text-destructive"}`}>
              {win ? "+" : "-"}${Math.abs(m.pnlNet).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <span className="text-lg text-muted-foreground font-medium ml-2">USD</span>
            </div>
          </div>
          <div className="grid grid-cols-3 rounded-2xl border border-border divide-x divide-border text-center">
            {[["Entry", trade.entry_price], ["Exit", trade.exit_price ?? "—"], ["Lots", trade.position_size]].map(([l, v]) => (
              <div key={l as string} className="py-3">
                <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{l}</div>
                <div className="font-semibold text-foreground tabular-nums">{String(v)}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-2">
            <div>
              <div className="font-bold tracking-wide text-foreground">TRADINJOURNAL</div>
              <div className="text-xs text-muted-foreground">Get your trade card at pipfolio.lovable.app</div>
            </div>
            <div className="bg-foreground p-1.5 rounded-md"><QRCodeSVG value={SITE} size={52} /></div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={share} disabled={busy}><Share2 className="w-4 h-4 mr-2" />Share Image</Button>
          <Button onClick={download} disabled={busy}><Download className="w-4 h-4 mr-2" />Download PNG</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
