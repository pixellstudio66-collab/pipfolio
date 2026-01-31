import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Brain, Shield, Sparkles, Plus, Trash2, Edit3, 
  Check, X, RotateCcw, GripVertical, ToggleLeft, ToggleRight 
} from "lucide-react";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTradingRules, TradingRule } from "@/hooks/useTradingRules";
import { toast } from "sonner";

const TradingRules = () => {
  const { 
    rules, 
    isLoading, 
    addRule, 
    updateRule, 
    deleteRule, 
    toggleRuleActive,
    resetToDefaults 
  } = useTradingRules();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<TradingRule | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [newRuleText, setNewRuleText] = useState("");
  const [newRuleCategory, setNewRuleCategory] = useState<TradingRule["category"]>("execution");
  const [filterCategory, setFilterCategory] = useState<"all" | TradingRule["category"]>("all");

  const getCategoryIcon = (category: TradingRule["category"]) => {
    switch (category) {
      case "risk":
        return <Shield className="w-4 h-4" />;
      case "psychology":
        return <Brain className="w-4 h-4" />;
      default:
        return <Sparkles className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: TradingRule["category"]) => {
    switch (category) {
      case "risk":
        return "text-destructive bg-destructive/10 border-destructive/20";
      case "psychology":
        return "text-accent bg-accent/10 border-accent/20";
      default:
        return "text-primary bg-primary/10 border-primary/20";
    }
  };

  const getCategoryLabel = (category: TradingRule["category"]) => {
    switch (category) {
      case "risk":
        return "Risk Management";
      case "psychology":
        return "Psychology";
      default:
        return "Execution";
    }
  };

  const handleAddRule = () => {
    if (!newRuleText.trim()) {
      toast.error("Please enter a rule");
      return;
    }
    addRule(newRuleText.trim(), newRuleCategory);
    setNewRuleText("");
    setNewRuleCategory("execution");
    setIsAddDialogOpen(false);
    toast.success("Rule added successfully");
  };

  const handleUpdateRule = () => {
    if (!editingRule || !editingRule.text.trim()) {
      toast.error("Please enter a rule");
      return;
    }
    updateRule(editingRule.id, { 
      text: editingRule.text.trim(), 
      category: editingRule.category 
    });
    setEditingRule(null);
    toast.success("Rule updated successfully");
  };

  const handleDeleteRule = (id: string) => {
    deleteRule(id);
    setDeleteConfirmId(null);
    toast.success("Rule deleted");
  };

  const handleResetToDefaults = () => {
    resetToDefaults();
    toast.success("Rules reset to defaults");
  };

  const filteredRules = filterCategory === "all" 
    ? rules 
    : rules.filter(r => r.category === filterCategory);

  const stats = {
    total: rules.length,
    active: rules.filter(r => r.isActive).length,
    risk: rules.filter(r => r.category === "risk").length,
    psychology: rules.filter(r => r.category === "psychology").length,
    execution: rules.filter(r => r.category === "execution").length,
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading rules...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />

      <main className="ml-[64px] md:ml-[256px] transition-all duration-300">
        {/* Header */}
        <div className="sticky top-0 z-40 border-b border-border/30 bg-background/80 backdrop-blur-xl">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-primary/20 to-primary/5 rounded-xl border border-primary/20">
                  <Brain className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight">Trading Rules</h1>
                  <p className="text-xs text-muted-foreground/80">Define and manage your trading discipline system</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleResetToDefaults}
                  className="text-muted-foreground"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-primary hover:bg-primary/90">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Rule
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Add New Trading Rule</DialogTitle>
                      <DialogDescription>
                        Create a new rule to help maintain your trading discipline.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Rule</label>
                        <Textarea
                          placeholder="e.g., Never risk more than 2% per trade"
                          value={newRuleText}
                          onChange={(e) => setNewRuleText(e.target.value)}
                          className="min-h-[80px]"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Category</label>
                        <Select value={newRuleCategory} onValueChange={(v) => setNewRuleCategory(v as TradingRule["category"])}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="risk">
                              <div className="flex items-center gap-2">
                                <Shield className="w-4 h-4 text-destructive" />
                                Risk Management
                              </div>
                            </SelectItem>
                            <SelectItem value="psychology">
                              <div className="flex items-center gap-2">
                                <Brain className="w-4 h-4 text-accent" />
                                Psychology
                              </div>
                            </SelectItem>
                            <SelectItem value="execution">
                              <div className="flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-primary" />
                                Execution
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleAddRule}>Add Rule</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 max-w-5xl mx-auto">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {[
              { label: "Total Rules", value: stats.total, color: "text-foreground" },
              { label: "Active", value: stats.active, color: "text-success" },
              { label: "Risk", value: stats.risk, color: "text-destructive" },
              { label: "Psychology", value: stats.psychology, color: "text-accent" },
              { label: "Execution", value: stats.execution, color: "text-primary" },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="notion-card p-4 text-center"
              >
                <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2 mb-6">
            <span className="text-sm text-muted-foreground">Filter:</span>
            {["all", "risk", "psychology", "execution"].map((cat) => (
              <Button
                key={cat}
                variant={filterCategory === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterCategory(cat as typeof filterCategory)}
                className="capitalize"
              >
                {cat === "all" ? "All" : getCategoryLabel(cat as TradingRule["category"])}
              </Button>
            ))}
          </div>

          {/* Rules List */}
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {filteredRules.map((rule, index) => (
                <motion.div
                  key={rule.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className={`notion-card-elevated p-4 group ${!rule.isActive ? "opacity-50" : ""}`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 mt-1 cursor-grab text-muted-foreground/40 hover:text-muted-foreground">
                      <GripVertical className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium border ${getCategoryColor(rule.category)}`}>
                          {getCategoryIcon(rule.category)}
                          {getCategoryLabel(rule.category)}
                        </span>
                        {!rule.isActive && (
                          <span className="text-xs text-muted-foreground bg-muted/50 px-2 py-0.5 rounded">
                            Disabled
                          </span>
                        )}
                      </div>
                      <p className={`text-sm ${rule.isActive ? "text-foreground" : "text-muted-foreground line-through"}`}>
                        {rule.text}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => toggleRuleActive(rule.id)}
                        title={rule.isActive ? "Disable rule" : "Enable rule"}
                      >
                        {rule.isActive ? (
                          <ToggleRight className="w-4 h-4 text-success" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-muted-foreground" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setEditingRule(rule)}
                      >
                        <Edit3 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteConfirmId(rule.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {filteredRules.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Brain className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>No rules found</p>
                <Button 
                  variant="link" 
                  onClick={() => setIsAddDialogOpen(true)}
                  className="mt-2"
                >
                  Add your first rule
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Edit Dialog */}
      <Dialog open={!!editingRule} onOpenChange={() => setEditingRule(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Trading Rule</DialogTitle>
          </DialogHeader>
          {editingRule && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Rule</label>
                <Textarea
                  value={editingRule.text}
                  onChange={(e) => setEditingRule({ ...editingRule, text: e.target.value })}
                  className="min-h-[80px]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select 
                  value={editingRule.category} 
                  onValueChange={(v) => setEditingRule({ ...editingRule, category: v as TradingRule["category"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="risk">Risk Management</SelectItem>
                    <SelectItem value="psychology">Psychology</SelectItem>
                    <SelectItem value="execution">Execution</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingRule(null)}>Cancel</Button>
            <Button onClick={handleUpdateRule}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Rule</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this trading rule? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteConfirmId && handleDeleteRule(deleteConfirmId)}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TradingRules;
