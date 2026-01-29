import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  BookOpen, 
  Database, 
  FlaskConical, 
  TrendingUp, 
  Calendar, 
  Image, 
  Brain, 
  BarChart3,
  Target,
  Shield,
  Zap
} from "lucide-react";

const features = [
  {
    icon: LayoutDashboard,
    title: "Premium Dashboard",
    description: "KPI cards with glassmorphism, live widgets, TradingView charts, and market bias selectors.",
    gradient: "from-blue-500/20 to-cyan-500/20",
    iconColor: "text-blue-400"
  },
  {
    icon: BookOpen,
    title: "Daily Journal",
    description: "Notion-style pages with market bias, key levels, emotional state tracking, and rich text notes.",
    gradient: "from-purple-500/20 to-pink-500/20",
    iconColor: "text-purple-400"
  },
  {
    icon: Database,
    title: "Trades Database",
    description: "Powerful table with sort, filter, tags, and multiple views. Every trade opens as a full page.",
    gradient: "from-emerald-500/20 to-teal-500/20",
    iconColor: "text-emerald-400"
  },
  {
    icon: FlaskConical,
    title: "Strategy Lab",
    description: "Build and document strategies with entry rules, confirmations, risk models, and auto insights.",
    gradient: "from-orange-500/20 to-amber-500/20",
    iconColor: "text-orange-400"
  },
  {
    icon: TrendingUp,
    title: "Backtesting Vault",
    description: "Premium analytics with strategy selector, equity curves, and comprehensive statistics.",
    gradient: "from-rose-500/20 to-red-500/20",
    iconColor: "text-rose-400"
  },
  {
    icon: Calendar,
    title: "Trading Calendar",
    description: "Color-coded days with daily P/L visible. Click any day to open journal and trades.",
    gradient: "from-indigo-500/20 to-violet-500/20",
    iconColor: "text-indigo-400"
  },
  {
    icon: Image,
    title: "Screenshot Library",
    description: "Gallery layout with before/after trades, backtests. Filter by strategy, market, result.",
    gradient: "from-pink-500/20 to-fuchsia-500/20",
    iconColor: "text-pink-400"
  },
  {
    icon: Brain,
    title: "AI Intelligence",
    description: "AI-powered trade review assistant, strategy feedback, and performance alerts.",
    gradient: "from-cyan-500/20 to-blue-500/20",
    iconColor: "text-cyan-400"
  },
  {
    icon: BarChart3,
    title: "Pro Analytics",
    description: "Equity curves, win rates by session, emotion vs performance, and automatic insights.",
    gradient: "from-green-500/20 to-emerald-500/20",
    iconColor: "text-green-400"
  },
  {
    icon: Target,
    title: "Goals & Rules",
    description: "Set trading goals, daily rules checklist, mindset reminders, and discipline tracking.",
    gradient: "from-yellow-500/20 to-orange-500/20",
    iconColor: "text-yellow-400"
  },
  {
    icon: Shield,
    title: "Risk Management",
    description: "Position sizing calculator, daily loss limits, max risk per trade, and drawdown alerts.",
    gradient: "from-red-500/20 to-rose-500/20",
    iconColor: "text-red-400"
  },
  {
    icon: Zap,
    title: "Quick Actions",
    description: "Floating action buttons for instant trade entry, screenshots, and quick notes.",
    gradient: "from-violet-500/20 to-purple-500/20",
    iconColor: "text-violet-400"
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5
    }
  }
};

export const FeaturesGrid = () => {
  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4 lg:pl-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Everything You Need to{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Trade Like a Pro
            </span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            A complete trading command center with Notion-level organization and TradeZella-grade analytics.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              className="group relative"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl`} />
              <div className="relative h-full p-6 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5">
                <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4`}>
                  <feature.icon className={`w-6 h-6 ${feature.iconColor}`} />
                </div>
                <h3 className="text-lg font-semibold mb-2 group-hover:text-primary transition-colors">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
