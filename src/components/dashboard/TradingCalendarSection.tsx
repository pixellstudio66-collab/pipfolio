import { motion } from "framer-motion";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      className="notion-card-elevated p-6"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="notion-section-header mb-0">
          <div className="notion-section-indicator bg-success" />
          <CalendarIcon className="w-4 h-4 text-muted-foreground/70" />
          <h3 className="notion-section-title">Trading Calendar</h3>
        </div>
        <div className="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 rounded-lg hover:bg-muted/50" 
            onClick={previousMonth}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-xs font-medium min-w-[80px] text-center">
            {format(currentMonth, "MMM yyyy")}
          </span>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 rounded-lg hover:bg-muted/50" 
            onClick={nextMonth}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Days of week */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day, i) => (
          <div key={i} className="text-center text-[10px] font-medium text-muted-foreground/60 py-1.5">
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
              transition={{ delay: 0.6 + index * 0.008 }}
              whileHover={{ scale: 1.08 }}
              className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs cursor-pointer transition-all duration-200 ${
                hasTrades
                  ? isProfitable
                    ? "bg-success/15 text-success border border-success/25 glow-success"
                    : isLoss
                    ? "bg-destructive/15 text-destructive border border-destructive/25"
                    : "bg-muted/50 text-muted-foreground border border-border/30"
                  : isToday
                  ? "border-2 border-primary bg-primary/5"
                  : "hover:bg-muted/30 border border-transparent"
              }`}
            >
              <span className={`font-medium text-[11px] ${isToday && !hasTrades ? "text-primary" : ""}`}>
                {format(day, "d")}
              </span>
              {hasTrades && (
                <span className="text-[9px] font-bold mt-0.5">
                  {isProfitable ? "+" : ""}{dayData.pnl.toFixed(0)}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-border/20">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-success/20 border border-success/30" />
          <span className="text-[10px] text-muted-foreground">Profit</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-destructive/20 border border-destructive/30" />
          <span className="text-[10px] text-muted-foreground">Loss</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-muted/50 border border-border/30" />
          <span className="text-[10px] text-muted-foreground">No Trade</span>
        </div>
      </div>

      <Link to="/calendar" className="block mt-4">
        <Button variant="ghost" size="sm" className="w-full text-xs h-9 border border-border/30 hover:bg-muted/30">
          View Full Calendar
        </Button>
      </Link>
    </motion.div>
  );
};
