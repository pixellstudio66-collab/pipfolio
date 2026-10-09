import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, Upload, Plus } from "lucide-react";
import { calculatePnL } from "@/utils/pnlCalculator";
import { PositionSizerDialog } from "@/components/PositionSizerDialog";
import { useTrades } from "@/hooks/useTrades";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { supabase } from "@/integrations/supabase/client";

type QuickSavedPayload = {
  resourceId?: string;
  instrument: string;
  direction: "long" | "short";
  entry_price: number;
  exit_price: number | null;
  stop_loss: number | null;
  target: number | null;
  lots: number;
  fees: number;
};

export const QuickTradeEntry = ({ onSaved }: { onSaved?: (payload?: QuickSavedPayload) => void }) => {
  const { createTrade } = useTrades();
  const { settings: riskSettings } = useRiskSettings();
  const [form, setForm] = useState({
    instrument: "",
    direction: "long",
    entry_price: "",
    stop_loss: "",
    target: "",
    exit_price: "",
    lots: "",
    fees: "0",
    screenshot: "",
  });
  const [uploading, setUploading] = useState(false);

  const live = useMemo(() => {
    const e = parseFloat(form.entry_price), x = parseFloat(form.exit_price), l = parseFloat(form.lots);
    if (!form.instrument || !e || !l) return null;
    return calculatePnL({
      instrument: form.instrument,
      direction: form.direction as any,
      entryPrice: e,
      exitPrice: x || null,
      stopLoss: parseFloat(form.stop_loss) || null,
      target: parseFloat(form.target) || null,
      lots: l,
      fees: parseFloat(form.fees) || 0,
      leverage: riskSettings?.leverage ?? null,
    });
  }, [form, riskSettings?.leverage]);

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const path = `${user.id}/${Date.now()}_${file.name}`;
      const { error } = await supabase.storage.from("trade-screenshots").upload(path, file);
      if (!error) setForm((f) => ({ ...f, screenshot: path }));
    } finally { setUploading(false); }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.instrument || !form.entry_price || !form.lots) return;
    const payload: QuickSavedPayload = {
      instrument: form.instrument,
      direction: form.direction as "long" | "short",
      entry_price: parseFloat(form.entry_price),
      exit_price: form.exit_price ? parseFloat(form.exit_price) : null,
      stop_loss: form.stop_loss ? parseFloat(form.stop_loss) : null,
      target: form.target ? parseFloat(form.target) : null,
      lots: parseFloat(form.lots),
      fees: parseFloat(form.fees) || 0,
    };
    createTrade.mutate({
      instrument: payload.instrument,
      position_type: payload.direction,
      entry_date: new Date().toISOString().split("T")[0],
      entry_price: payload.entry_price,
      exit_price: payload.exit_price,
      stop_loss: payload.stop_loss,
      target: payload.target,
      position_size: payload.lots,
      fees: payload.fees,
      screenshot_after: form.screenshot || null,
    }, { onSuccess: (saved) => { setForm({ instrument: "", direction: "long", entry_price: "", stop_loss: "", target: "", exit_price: "", lots: "", fees: "0", screenshot: "" }); onSaved?.({ ...payload, resourceId: saved.id }); } });
  };

  return (
    <Card className="p-5 border-border/50 bg-card/60 backdrop-blur">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Quick Trade Entry</h3>
        </div>
        <PositionSizerDialog
          defaultInstrument={form.instrument || "EURUSD"}
          defaultEntry={parseFloat(form.entry_price) || undefined}
          defaultStop={parseFloat(form.stop_loss) || undefined}
          onApply={(lots) => setForm((f) => ({ ...f, lots: lots.toFixed(2) }))}
        />
      </div>

      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <Label className="text-xs">Instrument</Label>
            <Input value={form.instrument} onChange={(e) => setForm({ ...form, instrument: e.target.value.toUpperCase() })} placeholder="XAUUSD" required />
          </div>
          <div>
            <Label className="text-xs">Direction</Label>
            <Select value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="long">Long / Buy</SelectItem>
                <SelectItem value="short">Short / Sell</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Lots / Size</Label>
            <Input type="number" step="0.01" value={form.lots} onChange={(e) => setForm({ ...form, lots: e.target.value })} placeholder="0.10" required />
          </div>
          <div>
            <Label className="text-xs">Fees ($)</Label>
            <Input type="number" step="0.01" value={form.fees} onChange={(e) => setForm({ ...form, fees: e.target.value })} />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <Label className="text-xs">Entry</Label>
            <Input type="number" step="0.0001" value={form.entry_price} onChange={(e) => setForm({ ...form, entry_price: e.target.value })} required />
          </div>
          <div>
            <Label className="text-xs">SL</Label>
            <Input type="number" step="0.0001" value={form.stop_loss} onChange={(e) => setForm({ ...form, stop_loss: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs">TP</Label>
            <Input type="number" step="0.0001" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs">Exit</Label>
            <Input type="number" step="0.0001" value={form.exit_price} onChange={(e) => setForm({ ...form, exit_price: e.target.value })} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer hover:text-foreground">
            <Upload className="w-4 h-4" />
            <span>{form.screenshot ? "Screenshot ✓" : uploading ? "Uploading…" : "Attach screenshot"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>

          {live && (
            <div className="ml-auto flex items-center gap-3 text-sm">
              {live.pips != null && <span className="text-muted-foreground">{live.pips.toFixed(1)} pips</span>}
              <span className={live.netPnL > 0 ? "text-success font-bold" : live.netPnL < 0 ? "text-destructive font-bold" : "font-bold"}>
                P&L: ${live.netPnL.toFixed(2)}
              </span>
              {live.rrPlanned != null && <span className="text-xs text-muted-foreground">R:R 1:{live.rrPlanned.toFixed(2)}</span>}
            </div>
          )}

          <Button type="submit" size="sm" className="gap-1" disabled={createTrade.isPending}>
            <Plus className="w-4 h-4" /> {createTrade.isPending ? "Saving…" : "Add Trade"}
          </Button>
        </div>
      </form>
    </Card>
  );
};
