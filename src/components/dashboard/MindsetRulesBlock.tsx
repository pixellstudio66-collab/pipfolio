import { useState } from "react";
import { motion } from "framer-motion";
import { Brain, CheckCircle2, Circle, Shield, Sparkles } from "lucide-react";

interface Rule {
  id: string;
  text: string;
  checked: boolean;
  category: "risk" | "psychology" | "execution";
}

export const MindsetRulesBlock = () => {
  const [rules, setRules] = useState<Rule[]>([
    { id: "1", text: "Follow HTF bias before entering", checked: false, category: "execution" },
    { id: "2", text: "Max 1% risk per trade", checked: false, category: "risk" },
    { id: "3", text: "No revenge trades", checked: false, category: "psychology" },
    { id: "4", text: "Journal every trade", checked: false, category: "execution" },
    { id: "5", text: "Wait for confirmation", checked: false, category: "execution" },
    { id: "6", text: "Respect stop loss — no moving it", checked: false, category: "risk" },
  ]);

  const toggleRule = (id: string) => {
    setRules(rules.map(rule => 
      rule.id === id ? { ...rule, checked: !rule.checked } : rule
    ));
  };

  const checkedCount = rules.filter(r => r.checked).length;
  const progress = (checkedCount / rules.length) * 100;

  const getCategoryIcon = (category: Rule["category"]) => {
    switch (category) {
      case "risk":
        return <Shield className="w-3 h-3" />;
      case "psychology":
        return <Brain className="w-3 h-3" />;
      default:
        return <Sparkles className="w-3 h-3" />;
    }
  };

  const getCategoryColor = (category: Rule["category"]) => {
    switch (category) {
      case "risk":
        return "text-destructive/60";
      case "psychology":
        return "text-accent/60";
      default:
        return "text-primary/60";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8 }}
      className="notion-card-elevated p-6"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="notion-section-header mb-0">
          <div className="notion-section-indicator bg-primary" />
          <Brain className="w-4 h-4 text-muted-foreground/70" />
          <h3 className="notion-section-title">Trading Rules</h3>
        </div>
        <span className="text-xs font-medium text-muted-foreground bg-muted/40 px-2 py-1 rounded-md">
          {checkedCount}/{rules.length}
        </span>
      </div>

      {/* Progress bar */}
      <div className="notion-progress mb-5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.6, delay: 0.9, ease: "easeOut" }}
          className={`notion-progress-bar ${progress === 100 ? "!bg-success" : ""}`}
        />
      </div>

      {/* Rules checklist */}
      <div className="space-y-1">
        {rules.map((rule, index) => (
          <motion.div
            key={rule.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 + index * 0.04 }}
            onClick={() => toggleRule(rule.id)}
            className={`group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200 border border-transparent ${
              rule.checked 
                ? "bg-success/5 border-success/20" 
                : "hover:bg-muted/30"
            }`}
          >
            <div className={`flex-shrink-0 transition-transform duration-200 ${rule.checked ? "scale-110" : "group-hover:scale-105"}`}>
              {rule.checked ? (
                <CheckCircle2 className="w-4 h-4 text-success" />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground/40" />
              )}
            </div>
            <span className={`flex-1 text-sm transition-all duration-200 ${
              rule.checked ? "text-muted-foreground line-through" : "text-foreground/90"
            }`}>
              {rule.text}
            </span>
            <span className={getCategoryColor(rule.category)}>
              {getCategoryIcon(rule.category)}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Completion message */}
      {progress === 100 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-5 p-4 bg-success/10 border border-success/20 rounded-xl text-center"
        >
          <div className="flex items-center justify-center gap-2 mb-1">
            <CheckCircle2 className="w-5 h-5 text-success" />
            <p className="text-sm font-semibold text-success">All Rules Confirmed</p>
          </div>
          <p className="text-xs text-success/70">You're ready to trade with discipline.</p>
        </motion.div>
      )}
    </motion.div>
  );
};
