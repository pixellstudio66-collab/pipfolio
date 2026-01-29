import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Target, Award, Brain, Flame } from "lucide-react";

const kpiCards = [
  { label: "Today's P/L", value: "+$1,234", change: "+12.5%", positive: true, icon: TrendingUp },
  { label: "Win Rate", value: "68.5%", change: "+3.2%", positive: true, icon: Target },
  { label: "Current Drawdown", value: "-2.3%", change: "Low", positive: true, icon: TrendingDown },
  { label: "Trades Today", value: "7", change: "5W 2L", positive: true, icon: Award },
  { label: "Discipline Score", value: "94/100", change: "Excellent", positive: true, icon: Brain },
  { label: "Streak", value: "5 Days", change: "Winning", positive: true, icon: Flame },
];

export const DashboardPreview = () => {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent pointer-events-none" />
      
      <div className="container mx-auto px-4 lg:pl-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Your Trading{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Command Center
            </span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Premium dashboard with glassmorphism design, real-time metrics, and everything you need at a glance.
          </p>
        </motion.div>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative max-w-6xl mx-auto"
        >
          {/* Glowing border effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/50 via-accent/50 to-primary/50 rounded-2xl blur-lg opacity-30" />
          
          {/* Dashboard Container */}
          <div className="relative rounded-2xl bg-card/80 backdrop-blur-xl border border-border/50 overflow-hidden shadow-2xl">
            {/* Window Header */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-muted/30">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
              </div>
              <span className="text-xs text-muted-foreground ml-2">Lucerra Lab — Dashboard</span>
            </div>

            {/* KPI Cards Grid */}
            <div className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
                {kpiCards.map((kpi, index) => (
                  <motion.div
                    key={kpi.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="group relative"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="relative p-4 rounded-xl bg-muted/30 backdrop-blur-sm border border-border/30 hover:border-primary/30 transition-all">
                      <div className="flex items-center justify-between mb-2">
                        <kpi.icon className={`w-4 h-4 ${kpi.positive ? 'text-success' : 'text-destructive'}`} />
                        <span className={`text-xs font-medium ${kpi.positive ? 'text-success' : 'text-destructive'}`}>
                          {kpi.change}
                        </span>
                      </div>
                      <p className="text-xl font-bold">{kpi.value}</p>
                      <p className="text-xs text-muted-foreground">{kpi.label}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Chart Placeholder */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-6 rounded-xl bg-muted/20 border border-border/30">
                  <h4 className="text-sm font-medium mb-4 text-muted-foreground">Equity Curve</h4>
                  <div className="h-48 flex items-end gap-1">
                    {[40, 45, 42, 55, 48, 60, 58, 70, 65, 75, 72, 85, 80, 90, 88, 95, 92, 100].map((height, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: 0 }}
                        whileInView={{ height: `${height}%` }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.05, duration: 0.5 }}
                        className="flex-1 bg-gradient-to-t from-primary to-accent rounded-t opacity-80 hover:opacity-100 transition-opacity"
                      />
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-xl bg-muted/20 border border-border/30">
                  <h4 className="text-sm font-medium mb-4 text-muted-foreground">Trading Rules Today</h4>
                  <div className="space-y-3">
                    {[
                      "Wait for confirmation before entry",
                      "Maximum 3 trades per session",
                      "No trading during high-impact news",
                      "Stick to 1:2 minimum R:R"
                    ].map((rule, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1 }}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/20"
                      >
                        <div className="w-5 h-5 rounded border-2 border-primary flex items-center justify-center">
                          <motion.div
                            initial={{ scale: 0 }}
                            whileInView={{ scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.5 + i * 0.1 }}
                            className="w-2.5 h-2.5 rounded-sm bg-primary"
                          />
                        </div>
                        <span className="text-sm">{rule}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
