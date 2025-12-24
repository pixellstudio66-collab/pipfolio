import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { MotivationalQuote } from "@/components/MotivationalQuote";
import bmwM4 from "@/assets/cars/bmw-m4.jpg";
import ferrariSF90 from "@/assets/cars/ferrari-sf90.jpg";
import landRoverDefender from "@/assets/cars/land-rover-defender.jpg";
import mercedesMaybach from "@/assets/cars/mercedes-maybach.jpg";
import porscheYellow from "@/assets/cars/porsche-yellow.jpg";
import porscheTrack from "@/assets/cars/porsche-track.jpg";
import porscheWhite from "@/assets/cars/porsche-white.jpg";
import { Trophy, Target, Zap, ArrowLeft } from "lucide-react";

const carCollection = [
  { 
    src: bmwM4, 
    name: "BMW M4 CS",
    description: "Power and Precision",
    quote: "Every successful trade brings you closer to this beast",
    specs: ["503 HP", "0-60 in 3.2s", "$120,000"]
  },
  { 
    src: ferrariSF90, 
    name: "Ferrari SF90 Stradale",
    description: "Excellence in Motion",
    quote: "The pinnacle of performance - your ultimate goal",
    specs: ["986 HP", "0-60 in 2.5s", "$625,000"]
  },
  { 
    src: landRoverDefender, 
    name: "Land Rover Defender Octa",
    description: "Unstoppable Force",
    quote: "Dominate any terrain, conquer any market",
    specs: ["626 HP", "Luxury Off-Road", "$150,000"]
  },
  { 
    src: mercedesMaybach, 
    name: "Mercedes-Maybach SL",
    description: "Luxury Meets Performance",
    quote: "Success tastes better in ultimate luxury",
    specs: ["577 HP", "Hand-Crafted", "$250,000"]
  },
  { 
    src: porscheYellow, 
    name: "Porsche 911 GT3 RS",
    description: "Track Domination",
    quote: "Precision engineering for precision trading",
    specs: ["518 HP", "Race-Ready", "$225,000"]
  },
  { 
    src: porscheTrack, 
    name: "Porsche 911 GT3 RS",
    description: "Racing Heritage",
    quote: "Born on the track, perfected for winners",
    specs: ["518 HP", "PDK Trans", "$225,000"]
  },
  { 
    src: porscheWhite, 
    name: "Porsche 911 GT3 RS",
    description: "Pure Performance",
    quote: "When discipline meets passion",
    specs: ["518 HP", "Carbon Fiber", "$225,000"]
  },
];

const Cars = () => {
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background/80">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <h1 className="text-2xl font-bold">Trade Pro</h1>
              <nav className="hidden md:flex gap-6">
                <Link to="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">Dashboard</Link>
                <Link to="/journal" className="text-muted-foreground hover:text-foreground transition-colors">Trades</Link>
                <Link to="/calendar" className="text-muted-foreground hover:text-foreground transition-colors">Calendar</Link>
                <Link to="/goals" className="text-muted-foreground hover:text-foreground transition-colors">Goals</Link>
                <Link to="/notes" className="text-muted-foreground hover:text-foreground transition-colors">Notes</Link>
                <Link to="/cars" className="text-primary font-medium">Cars</Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <ShaderSelector />
              <ThemeToggle />
              <Button variant="outline" onClick={signOut}>Sign Out</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <MotivationalQuote />
        
        {/* Hero Section */}
        <div className="mt-8 mb-12 text-center space-y-4">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="w-12 h-12 text-primary animate-pulse" />
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-premium bg-clip-text text-transparent">
              Your Dream Collection
            </h1>
            <Zap className="w-12 h-12 text-accent animate-pulse" />
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Every winning trade is a step closer to these masterpieces. Stay disciplined, stay focused, and make your dreams a reality.
          </p>
          <div className="flex items-center justify-center gap-8 mt-6">
            <div className="text-center">
              <Target className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Set Your Goals</p>
            </div>
            <div className="text-center">
              <Trophy className="w-8 h-8 text-accent mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Trade Smart</p>
            </div>
            <div className="text-center">
              <Zap className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Achieve Dreams</p>
            </div>
          </div>
        </div>

        {/* Car Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {carCollection.map((car, index) => (
            <Card key={index} className="group overflow-hidden border-2 hover:border-primary transition-all duration-300 hover:shadow-glow hover-scale">
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={car.src}
                  alt={car.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent opacity-60" />
              </div>
              <CardHeader>
                <CardTitle className="text-xl">{car.name}</CardTitle>
                <CardDescription className="text-base">{car.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm italic text-muted-foreground border-l-2 border-primary pl-4">
                  "{car.quote}"
                </p>
                <div className="flex justify-between text-sm">
                  {car.specs.map((spec, i) => (
                    <span key={i} className="font-medium text-foreground">
                      {spec}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Call to Action */}
        <div className="mt-12 text-center space-y-6">
          <Card className="p-8 bg-gradient-premium border-border max-w-3xl mx-auto">
            <h3 className="text-2xl font-bold mb-4">Ready to Make It Happen?</h3>
            <p className="text-muted-foreground mb-6">
              Start logging your trades, track your progress, and watch your portfolio grow. 
              These cars aren't just dreams—they're your rewards for dedication and discipline.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Link to="/journal/new">
                <Button variant="premium" size="lg">
                  Log New Trade
                </Button>
              </Link>
              <Link to="/goals">
                <Button variant="outline" size="lg">
                  View Your Goals
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Cars;
