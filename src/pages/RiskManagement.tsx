import { MotivationalQuote } from "@/components/MotivationalQuote";
import { RiskSettings } from "@/components/RiskSettings";
import { RiskCalculator } from "@/components/RiskCalculator";
import { Shield } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export default function RiskManagement() {
  return (
    <div className="min-h-screen bg-background/80">
      <PageHeader title="Risk Management" subtitle="Protect your capital" icon={Shield} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <MotivationalQuote />

        <div className="grid gap-6 md:grid-cols-2 mt-6">
          <RiskSettings />
          <RiskCalculator />
        </div>
      </div>
    </div>
  );
}
