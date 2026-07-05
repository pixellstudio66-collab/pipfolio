import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calcLotSize, calculatePnL } from "@/utils/pnlCalculator";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { Calculator } from "lucide-react";

export const PositionSizer = () => {
  const { settings } = useRiskSettings();
  const [instrument, setInstrument] = useState("EURUSD");
  const [entry, setEntry] = useState("");
  const [sl, setSl] = useState("");
  const [riskPct, setRiskPct] = useState<string>(settings?.max_risk_per_trade_percent?.toString() || "1");

  const balance = settings?.account_balance || 0;
  const rp = parseFloat(riskPct) || 0;
  const en = parseFloat(entry) || 0;
  const st = parseFloat(sl) || 0;
  const canCalc = balance > 0 && en > 0 && st > 0 && rp > 0;

  const sizing = canCalc ? calcLotSize(instrument, balance, rp, en, st) : null;
  const preview = sizing && sizing.lots > 0
    ? calculatePnL({ instrument, direction: en > st ? "long" : "short", entryPrice: en, stopLoss: st, lots: sizing.lots, leverage: settings?.leverage || null })
    : null;

  return (
    <Card className="p-5 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-4">
        <Calculator className="w-5 h-5 text-[#C4B5FD]" />
        <h3 className="text-lg font-bold obsidian-gradient-text">Position Sizer</h3>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Instrument</Label>
          <Input value={instrument} onChange={e => setInstrument(e.target.value.toUpperCase())} />
        </div>
        <div>
          <Label className="text-xs">Risk %</Label>
          <Input type="number" step="0.1" value={riskPct} onChange={e => setRiskPct(e.target.value)} />
        </div>
        <div>
          <Label className="text-xs">Entry Price</Label>
          <Input type="number" step="0.00001" value={entry} onChange={e => setEntry(e.target.value)} />
        </div>
        <div>
          <Label className="text-xs">Stop Loss</Label>
          <Input type="number" step="0.00001" value={sl} onChange={e => setSl(e.target.value)} />
        </div>
      </div>

      <div className="mt-4 p-4 rounded-lg bg-black/30 border border-white/5 space-y-2 text-sm">
        <Row label="Account Balance" value={balance > 0 ? `$${balance.toLocaleString()}` : "— set in Risk Settings"} />
        <Row label="$ at Risk" value={sizing ? `$${sizing.riskAmount.toFixed(2)}` : "—"} />
        <Row label="Pips at Risk" value={sizing ? sizing.pipsAtRisk.toFixed(1) : "—"} />
        <Row label="Pip Value / Lot" value={sizing ? `$${sizing.pipValuePerLot.toFixed(2)}` : "—"} />
        <Row label="Position Size (lots)" value={sizing && sizing.lots > 0 ? sizing.lots.toFixed(2) : "—"} highlight />
        <Row label="Notional" value={preview ? `$${preview.notional.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : "—"} />
        <Row label="Margin Required" value={preview && preview.margin != null ? `$${preview.margin.toFixed(2)}` : "— set leverage"} />
      </div>
    </Card>
  );
};

const Row = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
  <div className="flex items-center justify-between">
    <span className="text-muted-foreground">{label}</span>
    <span className={`kpi-num font-semibold ${highlight ? "text-[#00FF99] text-base" : "text-white"}`}>{value}</span>
  </div>
);
