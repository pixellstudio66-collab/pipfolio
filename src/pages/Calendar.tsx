import { useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from "date-fns";
import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTrades } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { MotivationalQuote } from "@/components/MotivationalQuote";

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { trades } = useTrades();

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const getDayData = (day: Date) => {
    const dayTrades = trades.filter(trade => 
      isSameDay(new Date(trade.entry_date), day)
    );
    
    const totalPnL = dayTrades.reduce((sum, trade) => {
      if (trade.exit_price) {
        const metrics = calculateTradeMetrics(trade);
        return sum + metrics.pnlNet;
      }
      return sum;
    }, 0);

    return {
      trades: dayTrades.length,
      pnl: totalPnL,
      isProfitable: totalPnL > 0,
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
              <h1 className="text-3xl font-bold mb-2">Trading Calendar</h1>
              <p className="text-muted-foreground">Daily performance overview</p>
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
            <Link to="/goals">
              <Button variant="outline">Goals</Button>
            </Link>
            <Link to="/notes">
              <Button variant="outline">Notes</Button>
            </Link>
            <Link to="/cars">
              <Button variant="outline">Cars</Button>
            </Link>
          </div>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <Button variant="outline" size="icon" onClick={previousMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-2xl font-semibold">
              {format(currentMonth, "MMMM yyyy")}
            </h2>
            <Button variant="outline" size="icon" onClick={nextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
              <div key={day} className="text-center font-semibold py-2 text-muted-foreground">
                {day}
              </div>
            ))}

            {Array.from({ length: monthStart.getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}

            {daysInMonth.map(day => {
              const dayData = getDayData(day);
              const isToday = isSameDay(day, new Date());

              return (
                <div
                  key={day.toISOString()}
                  className={`aspect-square border rounded-lg p-2 transition-colors ${
                    !isSameMonth(day, currentMonth)
                      ? "opacity-50"
                      : dayData.trades > 0
                      ? dayData.isProfitable
                        ? "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800"
                        : "bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800"
                      : isToday
                      ? "border-primary border-2"
                      : "hover:bg-muted"
                  }`}
                >
                  <div className="text-sm font-medium mb-1">
                    {format(day, "d")}
                  </div>
                  {dayData.trades > 0 && (
                    <div className="text-xs space-y-1">
                      <div className={`font-bold ${
                        dayData.pnl > 0 ? 'text-success' : dayData.pnl < 0 ? 'text-destructive' : 'text-muted-foreground'
                      }`}>
                        {dayData.pnl > 0 ? '✅' : dayData.pnl < 0 ? '❌' : '➖'} ${dayData.pnl.toFixed(2)}
                      </div>
                      <div className="text-muted-foreground">
                        {dayData.trades} trade{dayData.trades > 1 ? "s" : ""}
                      </div>
                      <div className="text-[10px] font-semibold">
                        {dayData.pnl > 0 ? 'PROFIT' : dayData.pnl < 0 ? 'LOSS' : 'B/E'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
