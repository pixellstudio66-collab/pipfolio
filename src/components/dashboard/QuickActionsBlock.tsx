import { motion } from "framer-motion";
import { Plus, BookOpen, FlaskConical, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export const QuickActionsBlock = () => {
  const actions = [
    {
      icon: Plus,
      label: "New Trade",
      description: "Log a new trade",
      href: "/journal/new",
      color: "bg-primary hover:bg-primary/90 text-primary-foreground",
    },
    {
      icon: BookOpen,
      label: "New Journal",
      description: "Write daily notes",
      href: "/notes",
      color: "bg-accent hover:bg-accent/90 text-accent-foreground",
    },
    {
      icon: FlaskConical,
      label: "New Strategy",
      description: "Create a strategy",
      href: "/strategy-vault",
      color: "bg-secondary hover:bg-secondary/90 text-secondary-foreground",
    },
    {
      icon: Camera,
      label: "Screenshot",
      description: "Upload chart",
      href: "/gallery",
      color: "bg-muted hover:bg-muted/80 text-foreground",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <span className="text-lg">⚡</span>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Quick Actions</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {actions.map((action, index) => (
          <Link key={action.label} to={action.href}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + index * 0.05 }}
            >
              <Button
                variant="outline"
                className={`w-full h-auto py-4 px-4 flex flex-col items-center gap-2 border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all group`}
              >
                <div className={`p-2.5 rounded-lg ${action.color} transition-transform group-hover:scale-110`}>
                  <action.icon className="w-4 h-4" />
                </div>
                <div className="text-center">
                  <p className="font-medium text-sm">{action.label}</p>
                  <p className="text-xs text-muted-foreground hidden sm:block">{action.description}</p>
                </div>
              </Button>
            </motion.div>
          </Link>
        ))}
      </div>
    </motion.div>
  );
};
