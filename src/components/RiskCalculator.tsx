import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calculator } from "lucide-react";
import { useRiskSettings } from "@/hooks/useRiskSettings";

export const RiskCalculator = () => {
  const { settings } = useRiskSettings();
  const [entryPrice, setEntryPrice] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [result, setResult] = useState<{
    positionSize: number;
    riskAmount: number;
    maxShares: number;
  } | null>(null);

  const calculateRisk = () => {
    if (!settings || !entryPrice || !stopLoss) return;

    const entry = parseFloat(entryPrice);
    const stop = parseFloat(stopLoss);
    const riskPerTrade = (settings.account_balance * settings.max_risk_per_trade_percent) / 100;
    const riskPerShare = Math.abs(entry - stop);
    const maxShares = Math.floor(riskPerTrade / riskPerShare);
    const positionSize = maxShares * entry;

    setResult({
      positionSize,
      riskAmount: riskPerTrade,
      maxShares,
    });
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Calculator className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Position Size Calculator</h3>
      </div>

      <div className="space-y-4">
        <div>
          <Label>Account Balance</Label>
          <Input
            type="number"
            value={settings?.account_balance || ""}
            disabled
            className="bg-muted"
          />
        </div>

        <div>
          <Label>Entry Price</Label>
          <Input
            type="number"
            step="0.01"
            value={entryPrice}
            onChange={(e) => setEntryPrice(e.target.value)}
            placeholder="100.00"
          />
        </div>

        <div>
          <Label>Stop Loss Price</Label>
          <Input
            type="number"
            step="0.01"
            value={stopLoss}
            onChange={(e) => setStopLoss(e.target.value)}
            placeholder="95.00"
          />
        </div>

        <Button onClick={calculateRisk} className="w-full">
          Calculate Position Size
        </Button>

        {result && (
          <div className="mt-4 p-4 bg-muted rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Max Position Size:</span>
              <span className="font-semibold">${result.positionSize.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Max Shares/Contracts:</span>
              <span className="font-semibold">{result.maxShares}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Risk Amount:</span>
              <span className="font-semibold text-destructive">${result.riskAmount.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
