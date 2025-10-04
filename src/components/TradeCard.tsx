import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Trade {
  id: string;
  symbol: string;
  type: "long" | "short";
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  pnl: number;
  date: string;
  strategy?: string;
  emotion?: string;
}

interface TradeCardProps {
  trade: Trade;
}

export const TradeCard = ({ trade }: TradeCardProps) => {
  const isProfit = trade.pnl > 0;

  return (
    <Card className="p-6 bg-card border-border hover:border-primary/50 transition-all cursor-pointer group">
      <div className="flex items-start justify-between">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-3">
            <h3 className="text-2xl font-bold">{trade.symbol}</h3>
            <Badge variant={trade.type === "long" ? "default" : "secondary"}>
              {trade.type.toUpperCase()}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Entry</p>
              <p className="text-lg font-semibold">${trade.entryPrice.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Exit</p>
              <p className="text-lg font-semibold">${trade.exitPrice.toFixed(2)}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Qty: </span>
              <span className="font-medium">{trade.quantity}</span>
            </div>
            {trade.strategy && (
              <Badge variant="outline" className="text-xs">
                {trade.strategy}
              </Badge>
            )}
          </div>

          <p className="text-xs text-muted-foreground">{trade.date}</p>
        </div>

        <div className="text-right">
          <div
            className={cn(
              "text-2xl font-bold flex items-center gap-2",
              isProfit ? "text-success" : "text-destructive"
            )}
          >
            {isProfit ? (
              <TrendingUp className="w-6 h-6" />
            ) : (
              <TrendingDown className="w-6 h-6" />
            )}
            {isProfit ? "+" : ""}${Math.abs(trade.pnl).toFixed(2)}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {((trade.pnl / (trade.entryPrice * trade.quantity)) * 100).toFixed(2)}%
          </p>
        </div>
      </div>
    </Card>
  );
};
