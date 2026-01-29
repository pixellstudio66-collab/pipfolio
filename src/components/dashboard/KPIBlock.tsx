import { motion } from "framer-motion";
import { TrendingUp, Target, Brain, TrendingDown } from "lucide-react";

interface KPIBlockProps {
  monthPnL: number;
  winRate: number;
  disciplineScore: number;
  maxDrawdown: number;
}

export const KPIBlock = ({ monthPnL, winRate, disciplineScore, maxDrawdown }: KPIBlockProps) => {
  const kpis = [
    {
      icon: TrendingUp,
      label: "Month P/L",
      value: `$${monthPnL.toFixed(2)}`,
      trend: monthPnL >= 0 ? "positive" : "negative",
      color: monthPnL >= 0 ? "text-success" : "text-destructive",
      bgColor: monthPnL >= 0 ? "bg-success/10" : "bg-destructive/10",
      borderColor: monthPnL >= 0 ? "border-success/30" : "border-destructive/30",
    },
    {
      icon: Target,
      label: "Win Rate",
      value: `${winRate.toFixed(1)}%`,
      trend: winRate >= 50 ? "positive" : "neutral",
      color: winRate >= 50 ? "text-primary" : "text-muted-foreground",
      bgColor: "bg-primary/10",
      borderColor: "border-primary/30",
    },
    {
      icon: Brain,
      label: "Discipline Score",
      value: `${disciplineScore}/10`,
      trend: disciplineScore >= 7 ? "positive" : "neutral",
      color: disciplineScore >= 7 ? "text-accent" : "text-muted-foreground",
      bgColor: "bg-accent/10",
      borderColor: "border-accent/30",
    },
    {
      icon: TrendingDown,
      label: "Drawdown",
      value: `${maxDrawdown.toFixed(1)}%`,
      trend: maxDrawdown <= 5 ? "positive" : "negative",
      color: maxDrawdown <= 5 ? "text-success" : "text-destructive",
      bgColor: maxDrawdown <= 5 ? "bg-success/10" : "bg-destructive/10",
      borderColor: maxDrawdown <= 5 ? "border-success/30" : "border-destructive/30",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, index) => (
        <motion.div
          key={kpi.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className={`relative overflow-hidden rounded-xl border ${kpi.borderColor} ${kpi.bgColor} backdrop-blur-sm p-5`}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-white/5 to-transparent rounded-bl-full" />
          
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                {kpi.label}
              </span>
            </div>
          </div>
          
          <div className="mt-4">
            <p className={`text-2xl font-bold ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        </motion.div>
      ))}
    </div>
  );
};
