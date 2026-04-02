import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp, Brain, Trash2, Shield, Target, Zap, RefreshCw } from "lucide-react";
import { useAIInsights } from "@/hooks/useAIInsights";
import { format } from "date-fns";

const ANALYSIS_TYPES = [
  { type: "full_swarm", label: "🤖 Full Swarm Analysis", desc: "All 4 agents: Patterns + Psychology + Strategy + Coaching", icon: Zap, color: "bg-primary/10 border-primary/30 hover:border-primary/50" },
  { type: "pattern_detection", label: "🔍 Pattern Detection", desc: "Find winning & losing patterns in your data", icon: TrendingUp, color: "bg-primary/10 border-primary/30 hover:border-primary/50" },
  { type: "psychology_analysis", label: "🧠 Psychology Analysis", desc: "Detect revenge trading, FOMO, overtrading", icon: Brain, color: "bg-muted border-muted-foreground/30 hover:border-muted-foreground/50" },
  { type: "strategy_grading", label: "📈 Strategy Grading", desc: "Grade each strategy A+ to F with recommendations", icon: Target, color: "bg-green-500/10 border-green-500/30 hover:border-green-500/50" },
  { type: "performance_analysis", label: "📊 Deep Performance", desc: "Consistency, risk mgmt, execution quality", icon: Shield, color: "bg-accent border-accent-foreground/30 hover:border-accent-foreground/50" },
];

export const AIInsightsPanel = () => {
  const { insights, isLoading, generateInsight, deleteInsight } = useAIInsights();

  const handleGenerateAnalysis = (type: string) => {
    generateInsight.mutate({ analysisType: type });
  };

  return (
    <div className="space-y-4">
      <Card className="p-6 bg-card/60 backdrop-blur-xl border-border/40">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Multi-Agent AI Swarm</h3>
          <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary">4 Agents</Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ANALYSIS_TYPES.map(({ type, label, desc, icon: Icon, color }) => (
            <button
              key={type}
              onClick={() => handleGenerateAnalysis(type)}
              disabled={generateInsight.isPending}
              className={`text-left p-4 rounded-xl border transition-all ${color} disabled:opacity-50`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className="w-4 h-4" />
                <span className="text-sm font-semibold">{label}</span>
              </div>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </button>
          ))}
        </div>

        {generateInsight.isPending && (
          <div className="flex items-center gap-2 mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <RefreshCw className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-primary">AI agents are analyzing your trades...</span>
          </div>
        )}
      </Card>

      {isLoading ? (
        <Card className="p-6">
          <p className="text-muted-foreground">Loading insights...</p>
        </Card>
      ) : insights.length === 0 ? (
        <Card className="p-6 text-center bg-card/60">
          <Sparkles className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            No AI insights yet. Run your first swarm analysis above!
          </p>
        </Card>
      ) : (
        insights.map((insight) => (
          <Card key={insight.id} className="p-6 bg-card/60 backdrop-blur-xl border-border/40">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-semibold capitalize flex items-center gap-2">
                  {insight.insight_type === "full_swarm" && "🤖"}
                  {insight.insight_type === "pattern_detection" && "🔍"}
                  {insight.insight_type === "psychology_analysis" && "🧠"}
                  {insight.insight_type === "strategy_grading" && "📈"}
                  {insight.insight_type === "performance_analysis" && "📊"}
                  {insight.insight_type.replace(/_/g, " ")}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(insight.created_at), "PPpp")}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteInsight.mutate(insight.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="whitespace-pre-wrap">{insight.content}</div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
};
