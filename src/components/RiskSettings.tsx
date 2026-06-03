import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { useRiskSettings } from "@/hooks/useRiskSettings";

export const RiskSettings = () => {
  const { settings, upsertSettings } = useRiskSettings();
  const [formData, setFormData] = useState({
    account_balance: 10000,
    max_risk_per_trade_percent: 2,
    daily_loss_limit_percent: 5,
    max_position_size_percent: 10,
    leverage: 100,
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        account_balance: settings.account_balance,
        max_risk_per_trade_percent: settings.max_risk_per_trade_percent,
        daily_loss_limit_percent: settings.daily_loss_limit_percent,
        max_position_size_percent: settings.max_position_size_percent,
        leverage: settings.leverage ?? 100,
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsertSettings.mutate(formData);
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Settings className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Risk Management Settings</h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Account Balance ($)</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.account_balance}
            onChange={(e) =>
              setFormData({ ...formData, account_balance: parseFloat(e.target.value) })
            }
            required
          />
        </div>

        <div>
          <Label>Max Risk Per Trade (%)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.max_risk_per_trade_percent}
            onChange={(e) =>
              setFormData({ ...formData, max_risk_per_trade_percent: parseFloat(e.target.value) })
            }
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            Risk ${((formData.account_balance * formData.max_risk_per_trade_percent) / 100).toFixed(2)} per trade
          </p>
        </div>

        <div>
          <Label>Daily Loss Limit (%)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.daily_loss_limit_percent}
            onChange={(e) =>
              setFormData({ ...formData, daily_loss_limit_percent: parseFloat(e.target.value) })
            }
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            Max daily loss: ${((formData.account_balance * formData.daily_loss_limit_percent) / 100).toFixed(2)}
          </p>
        </div>

        <div>
          <Label>Max Position Size (%)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.max_position_size_percent}
            onChange={(e) =>
              setFormData({ ...formData, max_position_size_percent: parseFloat(e.target.value) })
            }
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            Max position: ${((formData.account_balance * formData.max_position_size_percent) / 100).toFixed(2)}
          </p>
        </div>

        <div>
          <Label>Account Leverage (1 : N)</Label>
          <Input
            type="number"
            step="1"
            min="1"
            value={formData.leverage}
            onChange={(e) =>
              setFormData({ ...formData, leverage: parseFloat(e.target.value) || 1 })
            }
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            Used to compute real margin on the trade certificate (e.g. 100 = 1:100).
          </p>
        </div>

        <Button type="submit" className="w-full">
          Save Risk Settings
        </Button>
      </form>
    </Card>
  );
};
