import { MotivationalQuote } from "@/components/MotivationalQuote";
import { AIInsightsPanel } from "@/components/AIInsightsPanel";
import { Brain } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export default function AIInsights() {
  return (
    <div className="min-h-screen bg-background/80">
      <PageHeader title="AI Insights" subtitle="Your trading coach" icon={Brain} />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <MotivationalQuote />
        <div className="mt-6">
          <AIInsightsPanel />
        </div>
      </div>
    </div>
  );
}
