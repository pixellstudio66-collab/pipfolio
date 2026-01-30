import { motion } from "framer-motion";
import { TrendingUp, Target, Brain, TrendingDown, Activity, BarChart2 } from "lucide-react";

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
      value: monthPnL >= 0 ? `+$${monthPnL.toFixed(2)}` : `-$${Math.abs(monthPnL).toFixed(2)}`,
      trend: monthPnL >= 0 ? "positive" : "negative",
      color: monthPnL >= 0 ? "text-success" : "text-destructive",
      iconBg: monthPnL >= 0 ? "bg-success/15" : "bg-destructive/15",
      iconColor: monthPnL >= 0 ? "text-success" : "text-destructive",
      gradient: monthPnL >= 0 
        ? "from-success/10 via-success/5 to-transparent" 
        : "from-destructive/10 via-destructive/5 to-transparent",
    },
    {
      icon: Target,
      label: "Win Rate",
      value: `${winRate.toFixed(1)}%`,
      trend: winRate >= 50 ? "positive" : "neutral",
      color: winRate >= 50 ? "text-primary" : "text-muted-foreground",
      iconBg: "bg-primary/15",
      iconColor: "text-primary",
      gradient: "from-primary/10 via-primary/5 to-transparent",
    },
    {
      icon: Brain,
      label: "Discipline Score",
      value: `${disciplineScore}/10`,
      trend: disciplineScore >= 7 ? "positive" : "neutral",
      color: disciplineScore >= 7 ? "text-accent" : "text-muted-foreground",
      iconBg: "bg-accent/15",
      iconColor: "text-accent",
      gradient: "from-accent/10 via-accent/5 to-transparent",
    },
    {
      icon: TrendingDown,
      label: "Drawdown",
      value: `${maxDrawdown.toFixed(1)}%`,
      trend: maxDrawdown <= 5 ? "positive" : "negative",
      color: maxDrawdown <= 5 ? "text-success" : "text-destructive",
      iconBg: maxDrawdown <= 5 ? "bg-success/15" : "bg-destructive/15",
      iconColor: maxDrawdown <= 5 ? "text-success" : "text-destructive",
      gradient: maxDrawdown <= 5 
        ? "from-success/10 via-success/5 to-transparent" 
        : "from-destructive/10 via-destructive/5 to-transparent",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, index) => (
        <motion.div
          key={kpi.label}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ 
            delay: index * 0.08,
            type: "spring",
            stiffness: 300,
            damping: 25
          }}
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
          className="notion-kpi group"
        >
          {/* Gradient overlay */}
          <div className={`absolute inset-0 bg-gradient-to-br ${kpi.gradient} rounded-xl opacity-60`} />
          
          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-4">
              <div className={`p-2.5 rounded-xl ${kpi.iconBg} transition-transform duration-200 group-hover:scale-110`}>
                <kpi.icon className={`w-4 h-4 ${kpi.iconColor}`} />
              </div>
              <Activity className="w-3 h-3 text-muted-foreground/50" />
            </div>
            
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground/70 uppercase tracking-wider">
                {kpi.label}
              </p>
              <p className={`text-2xl font-bold tracking-tight ${kpi.color}`}>
                {kpi.value}
              </p>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
};
