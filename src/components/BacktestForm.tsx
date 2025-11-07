import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BacktestTradeInput } from "@/hooks/useBacktestTrades";

interface BacktestFormProps {
  onSubmit: (trade: BacktestTradeInput) => void;
  backtestId: string;
  initialData?: Partial<BacktestTradeInput>;
}

export const BacktestForm = ({ onSubmit, backtestId, initialData }: BacktestFormProps) => {
  const [formData, setFormData] = useState<Partial<BacktestTradeInput>>({
    backtest_id: backtestId,
    direction: 'buy',
    ...initialData
  });

  useEffect(() => {
    setFormData(prev => ({ ...prev, backtest_id: backtestId }));
  }, [backtestId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.trade_date && formData.symbol && formData.entry_price && formData.position_size) {
      onSubmit(formData as BacktestTradeInput);
      setFormData({ backtest_id: backtestId, direction: 'buy' });
    }
  };

  // Auto-calculate P&L and R:R
  const calculateMetrics = () => {
    if (!formData.exit_price || !formData.entry_price || !formData.position_size) return null;
    
    const priceDiff = formData.direction === 'buy'
      ? parseFloat(formData.exit_price as any) - parseFloat(formData.entry_price as any)
      : parseFloat(formData.entry_price as any) - parseFloat(formData.exit_price as any);
    
    const pnl = priceDiff * parseFloat(formData.position_size as any);
    
    let rrRatio = null;
    if (formData.stop_loss && formData.take_profit) {
      const risk = Math.abs(parseFloat(formData.entry_price as any) - parseFloat(formData.stop_loss as any));
      const reward = Math.abs(parseFloat(formData.take_profit as any) - parseFloat(formData.entry_price as any));
      rrRatio = risk > 0 ? reward / risk : null;
    }

    return { pnl, rrRatio };
  };

  const metrics = calculateMetrics();

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="trade_date">Trade Date *</Label>
            <Input
              id="trade_date"
              type="date"
              value={formData.trade_date || ''}
              onChange={(e) => setFormData({ ...formData, trade_date: e.target.value })}
              required
            />
          </div>

          <div>
            <Label htmlFor="symbol">Symbol *</Label>
            <Input
              id="symbol"
              value={formData.symbol || ''}
              onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
              placeholder="BTC/USD, EUR/USD"
              required
            />
          </div>

          <div>
            <Label htmlFor="symbol_category">Category</Label>
            <Select value={formData.symbol_category || ''} onValueChange={(value) => setFormData({ ...formData, symbol_category: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="forex">💱 Forex</SelectItem>
                <SelectItem value="crypto">₿ Crypto</SelectItem>
                <SelectItem value="indices">📊 Indices</SelectItem>
                <SelectItem value="commodity">🛢️ Commodity</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <Label htmlFor="setup_type">Setup Type</Label>
            <Select value={formData.setup_type || ''} onValueChange={(value) => setFormData({ ...formData, setup_type: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select setup" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="breakout">Breakout</SelectItem>
                <SelectItem value="reversal">Reversal</SelectItem>
                <SelectItem value="trend-following">Trend Following</SelectItem>
                <SelectItem value="scalp">Scalp</SelectItem>
                <SelectItem value="swing">Swing</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="direction">Direction *</Label>
            <Select value={formData.direction} onValueChange={(value: 'buy' | 'sell') => setFormData({ ...formData, direction: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="buy">Buy / Long</SelectItem>
                <SelectItem value="sell">Sell / Short</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="result">Result</Label>
            <Select value={formData.result || ''} onValueChange={(value: 'win' | 'loss' | 'breakeven') => setFormData({ ...formData, result: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Auto-detect" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="win">✅ Win</SelectItem>
                <SelectItem value="loss">❌ Loss</SelectItem>
                <SelectItem value="breakeven">➖ Breakeven</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <Label htmlFor="entry_price">Entry Price *</Label>
            <Input
              id="entry_price"
              type="number"
              step="0.01"
              value={formData.entry_price || ''}
              onChange={(e) => setFormData({ ...formData, entry_price: parseFloat(e.target.value) })}
              required
            />
          </div>

          <div>
            <Label htmlFor="stop_loss">Stop Loss</Label>
            <Input
              id="stop_loss"
              type="number"
              step="0.01"
              value={formData.stop_loss || ''}
              onChange={(e) => setFormData({ ...formData, stop_loss: parseFloat(e.target.value) })}
            />
          </div>

          <div>
            <Label htmlFor="take_profit">Take Profit</Label>
            <Input
              id="take_profit"
              type="number"
              step="0.01"
              value={formData.take_profit || ''}
              onChange={(e) => setFormData({ ...formData, take_profit: parseFloat(e.target.value) })}
            />
          </div>

          <div>
            <Label htmlFor="exit_price">Exit Price</Label>
            <Input
              id="exit_price"
              type="number"
              step="0.01"
              value={formData.exit_price || ''}
              onChange={(e) => setFormData({ ...formData, exit_price: parseFloat(e.target.value) })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="position_size">Position Size *</Label>
            <Input
              id="position_size"
              type="number"
              step="0.01"
              value={formData.position_size || ''}
              onChange={(e) => setFormData({ ...formData, position_size: parseFloat(e.target.value) })}
              required
            />
          </div>

          <div>
            <Label htmlFor="risk_percent">Risk % of Account</Label>
            <Input
              id="risk_percent"
              type="number"
              step="0.1"
              value={formData.risk_percent || ''}
              onChange={(e) => setFormData({ ...formData, risk_percent: parseFloat(e.target.value) })}
              placeholder="1, 2, 3"
            />
          </div>
        </div>

        {metrics && (
          <Card className={`p-4 ${metrics.pnl > 0 ? 'bg-success/10 border-success/50' : metrics.pnl < 0 ? 'bg-destructive/10 border-destructive/50' : 'bg-muted'}`}>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Result</p>
                <p className="text-lg font-bold">
                  {metrics.pnl > 0 ? '✅ Win' : metrics.pnl < 0 ? '❌ Loss' : '➖ B/E'}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">P&L</p>
                <p className={`text-lg font-bold ${metrics.pnl > 0 ? 'text-success' : metrics.pnl < 0 ? 'text-destructive' : ''}`}>
                  ${metrics.pnl.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">R:R Ratio</p>
                <p className="text-lg font-bold">{metrics.rrRatio ? metrics.rrRatio.toFixed(2) : 'N/A'}</p>
              </div>
            </div>
          </Card>
        )}

        <div>
          <Label htmlFor="notes">Notes / Comments</Label>
          <Textarea
            id="notes"
            value={formData.notes || ''}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Trade execution notes, lessons learned..."
            rows={3}
          />
        </div>

        <div className="flex gap-3">
          <Button type="submit" className="flex-1">
            Add Trade
          </Button>
          <Button type="button" variant="outline" onClick={() => setFormData({ backtest_id: backtestId, direction: 'buy' })}>
            Clear
          </Button>
        </div>
      </form>
    </Card>
  );
};
