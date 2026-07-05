import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Target } from "lucide-react";

export const RRCalculator = () => {
  const [entry, setEntry] = useState("");
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");

  const { rr, breakeven, table } = useMemo(() => {
    const e = parseFloat(entry), s = parseFloat(sl), t = parseFloat(tp);
    if (!e || !s || !t) return { rr: null as number | null, breakeven: null as number | null, table: [] };
    const risk = Math.abs(e - s);
    const reward = Math.abs(t - e);
    const rr = risk > 0 ? reward / risk : null;
    const breakeven = rr ? 1 / (1 + rr) * 100 : null;
    const table = [30, 40, 50, 60, 70].map(wp => ({
      wp,
      expectancy: rr != null ? ((wp / 100) * rr - (1 - wp / 100)) : 0,
    }));
    return { rr, breakeven, table };
  }, [entry, sl, tp]);

  return (
    <Card className="p-5 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-4">
        <Target className="w-5 h-5 text-[#C4B5FD]" />
        <h3 className="text-lg font-bold obsidian-gradient-text">Risk / Reward</h3>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label className="text-xs">Entry</Label><Input type="number" value={entry} onChange={e => setEntry(e.target.value)} /></div>
        <div><Label className="text-xs">Stop</Label><Input type="number" value={sl} onChange={e => setSl(e.target.value)} /></div>
        <div><Label className="text-xs">Target</Label><Input type="number" value={tp} onChange={e => setTp(e.target.value)} /></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="p-4 rounded-lg bg-black/30 border border-white/5">
          <div className="text-[10px] uppercase text-muted-foreground tracking-wider">Planned R:R</div>
          <div className="kpi-num text-2xl font-bold text-[#A855F7] mt-1">{rr != null ? rr.toFixed(2) : "—"}</div>
        </div>
        <div className="p-4 rounded-lg bg-black/30 border border-white/5">
          <div className="text-[10px] uppercase text-muted-foreground tracking-wider">Breakeven Win %</div>
          <div className="kpi-num text-2xl font-bold text-[#00FF99] mt-1">{breakeven != null ? `${breakeven.toFixed(1)}%` : "—"}</div>
        </div>
      </div>
      {table.length > 0 && (
        <div className="mt-4 p-3 rounded-lg bg-black/30 border border-white/5">
          <div className="text-[10px] uppercase text-muted-foreground tracking-wider mb-2">Expectancy by Win Rate (R multiples)</div>
          <div className="grid grid-cols-5 gap-2 text-center">
            {table.map(row => (
              <div key={row.wp}>
                <div className="text-[10px] text-muted-foreground">{row.wp}%</div>
                <div className={`kpi-num font-semibold text-sm ${row.expectancy >= 0 ? "text-[#00FF99]" : "text-[#FF4D6D]"}`}>
                  {row.expectancy >= 0 ? "+" : ""}{row.expectancy.toFixed(2)}R
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};
