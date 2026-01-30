import { motion } from "framer-motion";
import { Plus, BookOpen, FlaskConical, Camera, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export const QuickActionsBlock = () => {
  const actions = [
    {
      icon: Plus,
      label: "New Trade",
      description: "Log a trade",
      href: "/journal/new",
      gradient: "from-primary/20 to-primary/5",
      iconBg: "bg-primary/20",
      iconColor: "text-primary",
      hoverBorder: "hover:border-primary/40",
    },
    {
      icon: BookOpen,
      label: "New Journal",
      description: "Write notes",
      href: "/notes",
      gradient: "from-accent/20 to-accent/5",
      iconBg: "bg-accent/20",
      iconColor: "text-accent",
      hoverBorder: "hover:border-accent/40",
    },
    {
      icon: FlaskConical,
      label: "New Strategy",
      description: "Build system",
      href: "/strategy-vault",
      gradient: "from-success/20 to-success/5",
      iconBg: "bg-success/20",
      iconColor: "text-success",
      hoverBorder: "hover:border-success/40",
    },
    {
      icon: Camera,
      label: "Screenshot",
      description: "Upload chart",
      href: "/gallery",
      gradient: "from-muted to-muted/50",
      iconBg: "bg-muted",
      iconColor: "text-foreground",
      hoverBorder: "hover:border-border",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      {/* Section Header */}
      <div className="notion-section-header">
        <div className="notion-section-indicator bg-primary" />
        <span className="text-base">⚡</span>
        <h3 className="notion-section-title">Quick Actions</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {actions.map((action, index) => (
          <Link key={action.label} to={action.href}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + index * 0.05 }}
              whileHover={{ y: -2, transition: { duration: 0.2 } }}
              className={`group relative overflow-hidden rounded-xl border border-border/30 ${action.hoverBorder} bg-card/60 backdrop-blur-sm p-4 transition-all duration-300 cursor-pointer`}
            >
              {/* Gradient overlay */}
              <div className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
              
              <div className="relative z-10 flex flex-col items-center gap-3">
                <div className={`p-3 rounded-xl ${action.iconBg} transition-transform duration-300 group-hover:scale-110`}>
                  <action.icon className={`w-5 h-5 ${action.iconColor}`} />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-sm">{action.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block">{action.description}</p>
                </div>
                <ArrowRight className="w-3 h-3 text-muted-foreground/50 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-0 group-hover:translate-x-1" />
              </div>
            </motion.div>
          </Link>
        ))}
      </div>
    </motion.div>
  );
};
