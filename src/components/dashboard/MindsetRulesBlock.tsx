import { useState } from "react";
import { motion } from "framer-motion";
import { Brain, CheckCircle2, Circle } from "lucide-react";

interface Rule {
  id: string;
  text: string;
  checked: boolean;
}

export const MindsetRulesBlock = () => {
  const [rules, setRules] = useState<Rule[]>([
    { id: "1", text: "Follow HTF bias before entering", checked: false },
    { id: "2", text: "Max 1% risk per trade", checked: false },
    { id: "3", text: "No revenge trades", checked: false },
    { id: "4", text: "Journal every trade", checked: false },
    { id: "5", text: "Wait for confirmation", checked: false },
    { id: "6", text: "Respect stop loss — no moving it", checked: false },
  ]);

  const toggleRule = (id: string) => {
    setRules(rules.map(rule => 
      rule.id === id ? { ...rule, checked: !rule.checked } : rule
    ));
  };

  const checkedCount = rules.filter(r => r.checked).length;
  const progress = (checkedCount / rules.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8 }}
      className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-primary rounded-full" />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
            <Brain className="w-4 h-4" />
            Trading Rules
          </h3>
        </div>
        <span className="text-xs text-muted-foreground">
          {checkedCount}/{rules.length} completed
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-muted rounded-full mb-4 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, delay: 0.9 }}
          className={`h-full rounded-full transition-colors ${
            progress === 100 ? "bg-success" : "bg-primary"
          }`}
        />
      </div>

      {/* Rules checklist */}
      <div className="space-y-2">
        {rules.map((rule, index) => (
          <motion.div
            key={rule.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 + index * 0.05 }}
            onClick={() => toggleRule(rule.id)}
            className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all hover:bg-muted/30 ${
              rule.checked ? "opacity-60" : ""
            }`}
          >
            {rule.checked ? (
              <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
            ) : (
              <Circle className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            )}
            <span className={`text-sm ${rule.checked ? "line-through text-muted-foreground" : ""}`}>
              {rule.text}
            </span>
          </motion.div>
        ))}
      </div>

      {progress === 100 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-3 bg-success/10 border border-success/20 rounded-lg text-center"
        >
          <p className="text-sm text-success font-medium">
            ✅ All rules checked! You're ready to trade.
          </p>
        </motion.div>
      )}
    </motion.div>
  );
};
