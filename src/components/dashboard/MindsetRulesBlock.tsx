import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Brain, CheckCircle2, Circle, Shield, Sparkles, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTradingRules } from "@/hooks/useTradingRules";

interface CheckedState {
  [key: string]: boolean;
}

export const MindsetRulesBlock = () => {
  const { activeRules } = useTradingRules();
  const [checked, setChecked] = useState<CheckedState>({});

  // Reset checked state daily
  useEffect(() => {
    const today = new Date().toDateString();
    const storedDate = localStorage.getItem("rules-checked-date");
    
    if (storedDate !== today) {
      localStorage.setItem("rules-checked-date", today);
      localStorage.removeItem("rules-checked-state");
      setChecked({});
    } else {
      const storedChecked = localStorage.getItem("rules-checked-state");
      if (storedChecked) {
        try {
          setChecked(JSON.parse(storedChecked));
        } catch {
          setChecked({});
        }
      }
    }
  }, []);

  // Save checked state
  useEffect(() => {
    localStorage.setItem("rules-checked-state", JSON.stringify(checked));
  }, [checked]);

  const toggleRule = (id: string) => {
    setChecked(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const checkedCount = activeRules.filter(r => checked[r.id]).length;
  const progress = activeRules.length > 0 ? (checkedCount / activeRules.length) * 100 : 0;

  const getCategoryIcon = (category: "risk" | "psychology" | "execution") => {
    switch (category) {
      case "risk":
        return <Shield className="w-3 h-3" />;
      case "psychology":
        return <Brain className="w-3 h-3" />;
      default:
        return <Sparkles className="w-3 h-3" />;
    }
  };

  const getCategoryColor = (category: "risk" | "psychology" | "execution") => {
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
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground bg-muted/40 px-2 py-1 rounded-md">
            {checkedCount}/{activeRules.length}
          </span>
          <Link to="/trading-rules">
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <Settings className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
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
        {activeRules.slice(0, 6).map((rule, index) => (
          <motion.div
            key={rule.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 + index * 0.04 }}
            onClick={() => toggleRule(rule.id)}
            className={`group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200 border border-transparent ${
              checked[rule.id] 
                ? "bg-success/5 border-success/20" 
                : "hover:bg-muted/30"
            }`}
          >
            <div className={`flex-shrink-0 transition-transform duration-200 ${checked[rule.id] ? "scale-110" : "group-hover:scale-105"}`}>
              {checked[rule.id] ? (
                <CheckCircle2 className="w-4 h-4 text-success" />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground/40" />
              )}
            </div>
            <span className={`flex-1 text-sm transition-all duration-200 ${
              checked[rule.id] ? "text-muted-foreground line-through" : "text-foreground/90"
            }`}>
              {rule.text}
            </span>
            <span className={getCategoryColor(rule.category)}>
              {getCategoryIcon(rule.category)}
            </span>
          </motion.div>
        ))}
        
        {activeRules.length > 6 && (
          <Link to="/trading-rules" className="block">
            <div className="text-center py-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
              +{activeRules.length - 6} more rules →
            </div>
          </Link>
        )}
      </div>

      {/* Completion message */}
      {progress === 100 && activeRules.length > 0 && (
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

      {activeRules.length === 0 && (
        <div className="text-center py-6 text-muted-foreground">
          <p className="text-sm">No active rules</p>
          <Link to="/trading-rules" className="text-xs text-primary hover:underline">
            Add trading rules →
          </Link>
        </div>
      )}
    </motion.div>
  );
};
