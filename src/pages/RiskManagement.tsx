import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { MotivationalQuote } from "@/components/MotivationalQuote";
import { RiskSettings } from "@/components/RiskSettings";
import { RiskCalculator } from "@/components/RiskCalculator";
import { Shield, ArrowLeft } from "lucide-react";

export default function RiskManagement() {
  return (
    <div className="min-h-screen bg-background/80">
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <Shield className="h-6 w-6 text-primary" />
                <h1 className="text-xl font-bold">Risk Management</h1>
              </div>
            </div>
            <div className="flex gap-2">
              <ShaderSelector />
              <ThemeToggle />
              <Link to="/dashboard">
                <Button variant="outline">Dashboard</Button>
              </Link>
              <Link to="/journal">
                <Button variant="outline">Journal</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <MotivationalQuote />
        
        <div className="grid gap-6 md:grid-cols-2 mt-6">
          <RiskSettings />
          <RiskCalculator />
        </div>
      </div>
    </div>
  );
}
