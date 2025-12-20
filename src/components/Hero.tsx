import { Button } from "@/components/ui/button";
import { ArrowRight, TrendingUp, BarChart3, Target, Palette } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-trading.jpg";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";

export const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Theme Toggle and Shader Selector */}
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <ShaderSelector />
        <ThemeToggle />
      </div>
      {/* Background with gradient overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src={heroImage} 
          alt="Trading Dashboard" 
          className="w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/90 to-background/95"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-block">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium">
              <TrendingUp className="w-4 h-4" />
              Professional Trading Journal
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
            Master Your Trading
            <span className="block mt-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              With Every Entry
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
            Track, analyze, and improve your trading performance with our premium journaling platform designed for serious traders.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link to="/auth">
              <Button size="lg" variant="premium" className="text-lg px-8 py-6">
                Get Started
                <ArrowRight className="ml-2" />
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                Sign In
              </Button>
            </Link>
            <Link to="/themes">
              <Button size="lg" variant="ghost" className="text-lg px-8 py-6 gap-2">
                <Palette className="w-5 h-5" />
                Themes
              </Button>
            </Link>
          </div>

          {/* Feature highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 pt-16 border-t border-border">
            <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 transition-all">
              <div className="p-3 rounded-full bg-primary/10">
                <BarChart3 className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Detailed Analytics</h3>
              <p className="text-sm text-muted-foreground text-center">
                Track win rates, P&L, and performance metrics
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 transition-all">
              <div className="p-3 rounded-full bg-accent/10">
                <Target className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-lg font-semibold">Trade Psychology</h3>
              <p className="text-sm text-muted-foreground text-center">
                Log emotions and mental state for each trade
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 transition-all">
              <div className="p-3 rounded-full bg-success/10">
                <TrendingUp className="w-6 h-6 text-success" />
              </div>
              <h3 className="text-lg font-semibold">Pattern Recognition</h3>
              <p className="text-sm text-muted-foreground text-center">
                Identify winning strategies and improve over time
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
