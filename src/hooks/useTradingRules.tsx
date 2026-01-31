import { useState, useEffect } from "react";

export interface TradingRule {
  id: string;
  text: string;
  category: "risk" | "psychology" | "execution";
  isActive: boolean;
  createdAt: string;
}

const DEFAULT_RULES: TradingRule[] = [
  { id: "1", text: "Follow HTF bias before entering", category: "execution", isActive: true, createdAt: new Date().toISOString() },
  { id: "2", text: "Max 1% risk per trade", category: "risk", isActive: true, createdAt: new Date().toISOString() },
  { id: "3", text: "No revenge trades", category: "psychology", isActive: true, createdAt: new Date().toISOString() },
  { id: "4", text: "Journal every trade", category: "execution", isActive: true, createdAt: new Date().toISOString() },
  { id: "5", text: "Wait for confirmation", category: "execution", isActive: true, createdAt: new Date().toISOString() },
  { id: "6", text: "Respect stop loss — no moving it", category: "risk", isActive: true, createdAt: new Date().toISOString() },
];

const STORAGE_KEY = "trading-rules";

export const useTradingRules = () => {
  const [rules, setRules] = useState<TradingRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load rules from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setRules(JSON.parse(stored));
      } catch {
        setRules(DEFAULT_RULES);
      }
    } else {
      setRules(DEFAULT_RULES);
    }
    setIsLoading(false);
  }, []);

  // Save rules to localStorage whenever they change
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
    }
  }, [rules, isLoading]);

  const addRule = (text: string, category: TradingRule["category"]) => {
    const newRule: TradingRule = {
      id: crypto.randomUUID(),
      text,
      category,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setRules(prev => [...prev, newRule]);
  };

  const updateRule = (id: string, updates: Partial<Omit<TradingRule, "id" | "createdAt">>) => {
    setRules(prev => prev.map(rule => 
      rule.id === id ? { ...rule, ...updates } : rule
    ));
  };

  const deleteRule = (id: string) => {
    setRules(prev => prev.filter(rule => rule.id !== id));
  };

  const toggleRuleActive = (id: string) => {
    setRules(prev => prev.map(rule => 
      rule.id === id ? { ...rule, isActive: !rule.isActive } : rule
    ));
  };

  const reorderRules = (startIndex: number, endIndex: number) => {
    setRules(prev => {
      const result = Array.from(prev);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);
      return result;
    });
  };

  const resetToDefaults = () => {
    setRules(DEFAULT_RULES);
  };

  return {
    rules,
    isLoading,
    addRule,
    updateRule,
    deleteRule,
    toggleRuleActive,
    reorderRules,
    resetToDefaults,
    activeRules: rules.filter(r => r.isActive),
  };
};
