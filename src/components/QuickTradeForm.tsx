import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BacktestTradeInput } from "@/hooks/useBacktestTrades";
import { Plus, Zap } from "lucide-react";

interface QuickTradeFormProps {
  backtestId: string;
  onSubmit: (trade: BacktestTradeInput) => void;
}

export const QuickTradeForm = ({ backtestId, onSubmit }: QuickTradeFormProps) => {
  const [form, setForm] = useState<Partial<BacktestTradeInput>>({
    backtest_id: backtestId,
    direction: "buy",
    trade_date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    setForm((prev) => ({ ...prev, backtest_id: backtestId }));
  }, [backtestId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.trade_date && form.symbol && form.entry_price && form.position_size) {
      onSubmit(form as BacktestTradeInput);
      setForm({
        backtest_id: backtestId,
        direction: "buy",
        trade_date: new Date().toISOString().split("T")[0],
      });
    }
  };

  const update = (key: string, value: any) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-border/30 bg-card/50 backdrop-blur-sm p-4">
      <div className="flex items-center gap-2 mb-3">
        <Zap className="w-4 h-4 text-primary" />
        <span className="text-sm font-semibold">Quick Add Trade</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-9 gap-2 items-end">
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Date</label>
          <Input type="date" value={form.trade_date || ""} onChange={(e) => update("trade_date", e.target.value)} className="h-9 text-xs" required />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Symbol</label>
          <Input value={form.symbol || ""} onChange={(e) => update("symbol", e.target.value.toUpperCase())} placeholder="XAUUSD" className="h-9 text-xs" required />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Direction</label>
          <Select value={form.direction} onValueChange={(v) => update("direction", v)}>
            <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="buy">Long</SelectItem>
              <SelectItem value="sell">Short</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Entry</label>
          <Input type="number" step="0.01" value={form.entry_price || ""} onChange={(e) => update("entry_price", parseFloat(e.target.value))} className="h-9 text-xs" required />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">SL</label>
          <Input type="number" step="0.01" value={form.stop_loss || ""} onChange={(e) => update("stop_loss", parseFloat(e.target.value))} className="h-9 text-xs" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">TP</label>
          <Input type="number" step="0.01" value={form.take_profit || ""} onChange={(e) => update("take_profit", parseFloat(e.target.value))} className="h-9 text-xs" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Exit</label>
          <Input type="number" step="0.01" value={form.exit_price || ""} onChange={(e) => update("exit_price", parseFloat(e.target.value))} className="h-9 text-xs" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Size</label>
          <Input type="number" step="0.01" value={form.position_size || ""} onChange={(e) => update("position_size", parseFloat(e.target.value))} className="h-9 text-xs" required />
        </div>
        <div>
          <Button type="submit" size="sm" className="h-9 w-full gap-1">
            <Plus className="w-3 h-3" /> Add
          </Button>
        </div>
      </div>
    </form>
  );
};
