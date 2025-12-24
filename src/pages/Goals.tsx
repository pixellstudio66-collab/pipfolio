import { useState } from "react";
import { format } from "date-fns";
import { Plus, Trash2, Target, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGoals } from "@/hooks/useGoals";
import { useTrades } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { MotivationalQuote } from "@/components/MotivationalQuote";

export default function Goals() {
  const { goals, isLoading, createGoal, deleteGoal } = useGoals();
  const { trades } = useTrades();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    goal_type: "monthly" as "weekly" | "monthly",
    target_type: "pnl" as "pnl" | "rr" | "win_rate",
    target_value: "",
    start_date: format(new Date(), "yyyy-MM-dd"),
    end_date: format(new Date(), "yyyy-MM-dd"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createGoal.mutate({
      ...formData,
      target_value: parseFloat(formData.target_value),
    });
    setOpen(false);
    setFormData({
      goal_type: "monthly",
      target_type: "pnl",
      target_value: "",
      start_date: format(new Date(), "yyyy-MM-dd"),
      end_date: format(new Date(), "yyyy-MM-dd"),
    });
  };

  const calculateProgress = (goal: any) => {
    const goalTrades = trades.filter(trade => {
      const tradeDate = new Date(trade.entry_date);
      return tradeDate >= new Date(goal.start_date) && tradeDate <= new Date(goal.end_date);
    });

    let current = 0;
    
    if (goal.target_type === "pnl") {
      current = goalTrades.reduce((sum, trade) => {
        if (trade.exit_price) {
          const metrics = calculateTradeMetrics(trade);
          return sum + metrics.pnlNet;
        }
        return sum;
      }, 0);
    } else if (goal.target_type === "rr") {
      const validTrades = goalTrades.filter(t => t.exit_price && t.stop_loss && t.target);
      if (validTrades.length > 0) {
        const rrSum = validTrades.reduce((sum, trade) => {
          const metrics = calculateTradeMetrics(trade);
          return sum + (metrics.riskReward || 0);
        }, 0);
        current = rrSum / validTrades.length;
      }
    } else if (goal.target_type === "win_rate") {
      const closedTrades = goalTrades.filter(t => t.exit_price);
      if (closedTrades.length > 0) {
        const winners = closedTrades.filter(t => {
          const metrics = calculateTradeMetrics(t);
          return metrics.isWin;
        }).length;
        current = (winners / closedTrades.length) * 100;
      }
    }

    return {
      current,
      percentage: (current / goal.target_value) * 100,
      trades: goalTrades.length,
    };
  };

  return (
    <div className="min-h-screen bg-background/80 p-6">
      <div className="max-w-7xl mx-auto">
        <MotivationalQuote />
        
        <div className="mb-6 flex items-center justify-between mt-6">
          <div className="flex items-center gap-4">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold mb-2">Goals & Targets</h1>
              <p className="text-muted-foreground">Track your trading objectives</p>
            </div>
          </div>
          <div className="flex gap-2">
            <ShaderSelector />
            <ThemeToggle />
            <Link to="/dashboard">
              <Button variant="outline">Dashboard</Button>
            </Link>
            <Link to="/journal">
              <Button variant="outline">Journal</Button>
            </Link>
            <Link to="/calendar">
              <Button variant="outline">Calendar</Button>
            </Link>
            <Link to="/notes">
              <Button variant="outline">Notes</Button>
            </Link>
            <Link to="/cars">
              <Button variant="outline">Cars</Button>
            </Link>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  New Goal
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Goal</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label>Goal Type</Label>
                    <Select
                      value={formData.goal_type}
                      onValueChange={(value: "weekly" | "monthly") =>
                        setFormData({ ...formData, goal_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Target Type</Label>
                    <Select
                      value={formData.target_type}
                      onValueChange={(value: "pnl" | "rr" | "win_rate") =>
                        setFormData({ ...formData, target_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pnl">PnL ($)</SelectItem>
                        <SelectItem value="rr">Risk/Reward Ratio</SelectItem>
                        <SelectItem value="win_rate">Win Rate (%)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Target Value</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.target_value}
                      onChange={(e) =>
                        setFormData({ ...formData, target_value: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) =>
                        setFormData({ ...formData, start_date: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      value={formData.end_date}
                      onChange={(e) =>
                        setFormData({ ...formData, end_date: e.target.value })
                      }
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    Create Goal
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <div>Loading goals...</div>
          ) : goals.length === 0 ? (
            <Card className="col-span-full p-12 text-center">
              <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No goals yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first trading goal to start tracking progress
              </p>
            </Card>
          ) : (
            goals.map((goal) => {
              const progress = calculateProgress(goal);
              return (
                <Card key={goal.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="text-sm text-muted-foreground capitalize">
                        {goal.goal_type} Goal
                      </div>
                      <div className="text-lg font-semibold mt-1">
                        {goal.target_type === "pnl"
                          ? `$${goal.target_value.toFixed(2)}`
                          : goal.target_type === "rr"
                          ? `${goal.target_value}:1 RR`
                          : `${goal.target_value}% Win Rate`}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteGoal.mutate(goal.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span className="font-medium">
                        {goal.target_type === "pnl"
                          ? `$${progress.current.toFixed(2)}`
                          : goal.target_type === "rr"
                          ? `${progress.current.toFixed(2)}:1`
                          : `${progress.current.toFixed(1)}%`}
                      </span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${Math.min(progress.percentage, 100)}%` }}
                      />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {progress.percentage.toFixed(0)}% complete • {progress.trades} trades
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    {format(new Date(goal.start_date), "MMM d")} -{" "}
                    {format(new Date(goal.end_date), "MMM d, yyyy")}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
