import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, TrendingUp, Brain, Trash2 } from "lucide-react";
import { useAIInsights } from "@/hooks/useAIInsights";
import { format } from "date-fns";

export const AIInsightsPanel = () => {
  const { insights, isLoading, generateInsight, deleteInsight } = useAIInsights();

  const handleGenerateAnalysis = (type: string) => {
    generateInsight.mutate({ analysisType: type });
  };

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">AI-Powered Analysis</h3>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <Button
            onClick={() => handleGenerateAnalysis("weekly_summary")}
            disabled={generateInsight.isPending}
            variant="outline"
            className="w-full"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            Weekly Summary
          </Button>
          <Button
            onClick={() => handleGenerateAnalysis("pattern_detection")}
            disabled={generateInsight.isPending}
            variant="outline"
            className="w-full"
          >
            <TrendingUp className="h-4 w-4 mr-2" />
            Pattern Detection
          </Button>
          <Button
            onClick={() => handleGenerateAnalysis("performance_analysis")}
            disabled={generateInsight.isPending}
            variant="outline"
            className="w-full"
          >
            <Brain className="h-4 w-4 mr-2" />
            Deep Analysis
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-6">
          <p className="text-muted-foreground">Loading insights...</p>
        </Card>
      ) : insights.length === 0 ? (
        <Card className="p-6 text-center">
          <Sparkles className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            No AI insights yet. Generate your first analysis above!
          </p>
        </Card>
      ) : (
        insights.map((insight) => (
          <Card key={insight.id} className="p-6">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-semibold capitalize">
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
              <p className="whitespace-pre-wrap">{insight.content}</p>
            </div>
          </Card>
        ))
      )}
    </div>
  );
};
