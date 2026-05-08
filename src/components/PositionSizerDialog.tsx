import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calculator } from "lucide-react";
import { calcLotSize, calculatePnL, classifyInstrument } from "@/utils/pnlCalculator";
import { useRiskSettings } from "@/hooks/useRiskSettings";

interface Props {
  trigger?: React.ReactNode;
  defaultInstrument?: string;
  defaultEntry?: number;
  defaultStop?: number;
  onApply?: (lots: number) => void;
}

export const PositionSizerDialog = ({ trigger, defaultInstrument = "EURUSD", defaultEntry, defaultStop, onApply }: Props) => {
  const { settings } = useRiskSettings();
  const [open, setOpen] = useState(false);
  const [instrument, setInstrument] = useState(defaultInstrument);
  const [balance, setBalance] = useState(String(settings?.account_balance ?? 10000));
  const [risk, setRisk] = useState(String(settings?.max_risk_per_trade_percent ?? 1));
  const [entry, setEntry] = useState(defaultEntry ? String(defaultEntry) : "");
  const [stop, setStop] = useState(defaultStop ? String(defaultStop) : "");
  const [target, setTarget] = useState("");

  const result = useMemo(() => {
    const e = parseFloat(entry), s = parseFloat(stop), b = parseFloat(balance), r = parseFloat(risk);
    if (!e || !s || !b || !r) return null;
    const sizing = calcLotSize(instrument, b, r, e, s);
    let potentialReward = 0, rr: number | null = null;
    const t = parseFloat(target);
    if (t && sizing.lots > 0) {
      const dir = (t > e ? "long" : "short") as "long" | "short";
      const pnl = calculatePnL({ instrument, direction: dir, entryPrice: e, exitPrice: t, lots: sizing.lots });
      potentialReward = pnl.grossPnL;
      const risk = Math.abs(e - s);
      const reward = Math.abs(t - e);
      rr = risk > 0 ? reward / risk : null;
    }
    return { ...sizing, potentialReward, rr, cls: classifyInstrument(instrument) };
  }, [instrument, balance, risk, entry, stop, target]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm" className="gap-2">
            <Calculator className="w-4 h-4" /> Position Sizer
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary" /> Advanced Position Sizer
          </DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Instrument</Label>
            <Input value={instrument} onChange={(e) => setInstrument(e.target.value)} placeholder="EURUSD / XAUUSD / BTCUSD" />
          </div>
          <div>
            <Label className="text-xs">Account Balance ($)</Label>
            <Input type="number" value={balance} onChange={(e) => setBalance(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Risk %</Label>
            <Input type="number" step="0.1" value={risk} onChange={(e) => setRisk(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Entry Price</Label>
            <Input type="number" step="0.0001" value={entry} onChange={(e) => setEntry(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Stop Loss</Label>
            <Input type="number" step="0.0001" value={stop} onChange={(e) => setStop(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Target (optional)</Label>
            <Input type="number" step="0.0001" value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
        </div>

        {result && (
          <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-muted/40 border border-border/50">
            <Stat label="Recommended Lots" value={result.lots.toFixed(3)} accent />
            <Stat label="Risk Amount" value={`$${result.riskAmount.toFixed(2)}`} negative />
            <Stat label="Stop Distance" value={`${result.pipsAtRisk.toFixed(1)} pips`} />
            <Stat label="Pip Value / Lot" value={`$${result.pipValuePerLot.toFixed(2)}`} />
            {result.rr != null && <Stat label="R:R" value={`1 : ${result.rr.toFixed(2)}`} />}
            {!!result.potentialReward && <Stat label="Potential Reward" value={`$${result.potentialReward.toFixed(2)}`} positive />}
            <div className="col-span-2 text-[10px] text-muted-foreground">Class: {result.cls}</div>
          </div>
        )}

        <div className="flex gap-2 justify-end">
          {onApply && result && (
            <Button onClick={() => { onApply(result.lots); setOpen(false); }}>Apply Lot Size</Button>
          )}
          <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Stat = ({ label, value, accent, positive, negative }: any) => (
  <div className="text-center p-2 rounded bg-background/50 border border-border/30">
    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
    <p className={`text-sm font-bold ${accent ? "text-primary" : positive ? "text-success" : negative ? "text-destructive" : ""}`}>{value}</p>
  </div>
);
