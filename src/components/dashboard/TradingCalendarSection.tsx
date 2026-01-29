import { motion } from "framer-motion";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { useTrades } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, getDay } from "date-fns";
import { useState } from "react";

export const TradingCalendarSection = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { trades } = useTrades();

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);

  const getDayData = (day: Date) => {
    const dayTrades = trades.filter(trade => 
      isSameDay(new Date(trade.entry_date), day) && trade.exit_price !== null
    );
    
    const totalPnL = dayTrades.reduce((sum, trade) => {
      const metrics = calculateTradeMetrics(trade);
      return sum + metrics.pnlNet;
    }, 0);

    return {
      tradesCount: dayTrades.length,
      pnl: totalPnL,
    };
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
      className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-success rounded-full" />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
            <CalendarIcon className="w-4 h-4" />
            Trading Calendar
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={previousMonth}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium min-w-[100px] text-center">
            {format(currentMonth, "MMM yyyy")}
          </span>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={nextMonth}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Days of week */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
          <div key={i} className="text-center text-xs font-medium text-muted-foreground py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Empty cells for days before month start */}
        {Array.from({ length: startDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}

        {/* Days of the month */}
        {daysInMonth.map((day, index) => {
          const dayData = getDayData(day);
          const isToday = isSameDay(day, new Date());
          const hasTrades = dayData.tradesCount > 0;
          const isProfitable = dayData.pnl > 0;
          const isLoss = dayData.pnl < 0;

          return (
            <motion.div
              key={day.toISOString()}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 + index * 0.01 }}
              className={`aspect-square rounded-md flex flex-col items-center justify-center text-xs cursor-pointer transition-all hover:scale-105 ${
                hasTrades
                  ? isProfitable
                    ? "bg-success/20 text-success border border-success/30"
                    : isLoss
                    ? "bg-destructive/20 text-destructive border border-destructive/30"
                    : "bg-muted text-muted-foreground"
                  : isToday
                  ? "border-2 border-primary"
                  : "hover:bg-muted/50"
              }`}
            >
              <span className={`font-medium ${isToday && !hasTrades ? "text-primary" : ""}`}>
                {format(day, "d")}
              </span>
              {hasTrades && (
                <span className="text-[10px] font-semibold">
                  {isProfitable ? "+" : ""}{dayData.pnl.toFixed(0)}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm bg-success/20 border border-success/30" />
          <span>Profit</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm bg-destructive/20 border border-destructive/30" />
          <span>Loss</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm bg-muted border border-border" />
          <span>No Trade</span>
        </div>
      </div>

      <Link to="/calendar" className="block mt-4">
        <Button variant="outline" size="sm" className="w-full text-xs">
          View Full Calendar
        </Button>
      </Link>
    </motion.div>
  );
};
