import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator } from "lucide-react";

const PIP_VALUES: Record<string, number> = {
  EURUSD: 10, GBPUSD: 10, AUDUSD: 10, NZDUSD: 10,
  USDJPY: 6.67, GBPJPY: 6.67, EURJPY: 6.67, AUDJPY: 6.67,
  USDCHF: 10.75, EURGBP: 12.5, USDCAD: 7.5,
  XAUUSD: 10, XAGUSD: 50,
};

export const PipCalculatorInline = () => {
  const [balance, setBalance] = useState("10000");
  const [riskPct, setRiskPct] = useState("1");
  const [slPips, setSlPips] = useState("30");
  const [pair, setPair] = useState("EURUSD");
  const [result, setResult] = useState<any>(null);

  const calculate = () => {
    const bal = parseFloat(balance);
    const risk = parseFloat(riskPct);
    const sl = parseFloat(slPips);
    if (!bal || !risk || !sl) return;

    const maxRisk = bal * (risk / 100);
    const pipVal = PIP_VALUES[pair] || 10;
    const lots = maxRisk / (sl * pipVal);
    const units = lots * 100000;

    setResult({
      maxRisk: maxRisk.toFixed(2),
      lotSize: lots.toFixed(2),
      units: Math.round(units).toLocaleString(),
      pipValue: pipVal.toFixed(2),
      marginEst: (lots * 1000).toFixed(2),
    });
  };

  return (
    <Card className="p-4 bg-card/80 border-border/50">
      <div className="flex items-center gap-2 mb-3">
        <Calculator className="h-4 w-4 text-emerald-400" />
        <h4 className="font-semibold text-sm">Pip & Lot Size Calculator</h4>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div>
          <Label className="text-xs">Account Balance ($)</Label>
          <Input type="number" value={balance} onChange={e => setBalance(e.target.value)} className="h-8 text-sm" />
        </div>
        <div>
          <Label className="text-xs">Risk (%)</Label>
          <Input type="number" value={riskPct} onChange={e => setRiskPct(e.target.value)} className="h-8 text-sm" />
        </div>
        <div>
          <Label className="text-xs">Stop Loss (pips)</Label>
          <Input type="number" value={slPips} onChange={e => setSlPips(e.target.value)} className="h-8 text-sm" />
        </div>
        <div>
          <Label className="text-xs">Instrument</Label>
          <Select value={pair} onValueChange={setPair}>
            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.keys(PIP_VALUES).map(p => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button onClick={calculate} size="sm" className="w-full h-8">Calculate</Button>
        </div>
      </div>
      {result && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {[
            { label: "Max Risk", value: `$${result.maxRisk}`, color: "text-rose-400" },
            { label: "Lot Size", value: result.lotSize, color: "text-emerald-400" },
            { label: "Units", value: result.units, color: "text-cyan-400" },
            { label: "Pip Value", value: `$${result.pipValue}`, color: "text-amber-400" },
            { label: "Est. Margin", value: `$${result.marginEst}`, color: "text-violet-400" },
          ].map(r => (
            <div key={r.label} className="text-center p-2 rounded-lg bg-background/50 border border-border/30">
              <p className="text-[10px] text-muted-foreground">{r.label}</p>
              <p className={`text-sm font-bold ${r.color}`}>{r.value}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
