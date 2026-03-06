import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Sparkles, Image, Stars, Palette, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const shaderEffects = [
  { id: "none", label: "No Effect", description: "Clean, minimal background", preview: null },
  { id: "dot-shader", label: "Dot Shader", description: "Interactive dot grid effect", preview: null },
  { id: "warp-shader", label: "Warp Shader", description: "Fluid distortion effect", preview: null },
];

const heroThemes = [
  { id: "hero-liquid-glass-1", label: "Liquid Glass", preview: null, description: "Animated gradient liquid glass", isVideo: "/themes/liquid-glass-1.webm" },
  { id: "hero-liquid-glass-2", label: "Liquid Glass II", preview: null, description: "Flowing gradient animation", isVideo: "/themes/liquid-glass-2.webm" },
  { id: "hero-ai-studio", label: "AI Studio", preview: null, description: "Google AI Studio inspired dark theme" },
  { id: "hero-mystic", label: "Mystic Forest", preview: "/themes/mystic-forest.jpg" },
  { id: "hero-horizon", label: "Golden Horizon", preview: "/themes/golden-horizon.jpg" },
  { id: "hero-meadow", label: "Pink Meadow", preview: "/themes/pink-meadow.jpg" },
  { id: "hero-moonlit", label: "Moonlit Jungle", preview: "/themes/moonlit-jungle.jpg" },
  { id: "hero-tropical", label: "Tropical Paradise", preview: "/themes/tropical-paradise.jpg" },
  { id: "hero-storm", label: "Storm Valley", preview: "/themes/storm-valley.jpg" },
  { id: "hero-twilight", label: "Twilight Forest", preview: "/themes/twilight-forest.jpg" },
  { id: "hero-hills", label: "Moonlit Hills", preview: "/themes/moonlit-hills.jpg" },
  { id: "hero-rainbow", label: "Rainbow Temple", preview: "/themes/rainbow-temple.jpg" },
  { id: "hero-journey", label: "Golden Journey", preview: "/themes/golden-journey.jpg" },
  { id: "hero-crystal", label: "Dark Crystal", preview: "/themes/dark-crystal.jpg" },
  { id: "hero-mclaren", label: "McLaren Dark", preview: "/themes/mclaren-dark.png" },
  { id: "hero-wolf", label: "Wolf Moon", preview: "/themes/wolf-moon.jpg" },
  { id: "hero-peacock", label: "Peacock Cosmos", preview: "/themes/peacock-cosmos.jpg" },
  { id: "hero-waves", label: "Abstract Waves", preview: "/themes/abstract-waves-bw.jpg" },
  { id: "hero-synthwave", label: "Synthwave Desert", preview: "/themes/synthwave-desert.jpg" },
  { id: "hero-temple", label: "Asian Temple", preview: "/themes/asian-temple.jpg" },
  { id: "hero-anime-purple", label: "Anime Moon Purple", preview: "/themes/anime-moon-purple.jpg" },
  { id: "hero-anime-golden", label: "Anime Moon Golden", preview: "/themes/anime-moon-golden.jpg" },
  { id: "hero-anime-violet", label: "Anime Moon Violet", preview: "/themes/anime-moon-violet.jpg" },
  { id: "hero-anime-blue", label: "Anime Moon Blue", preview: "/themes/anime-moon-blue.jpg" },
  { id: "hero-anime-clouds", label: "Anime Clouds", preview: "/themes/anime-clouds.jpg" },
  { id: "hero-anime-city-sunset", label: "Anime City Sunset", preview: "/themes/anime-city-sunset.jpg" },
  { id: "hero-anime-city-green", label: "Anime City Green", preview: "/themes/anime-city-green.jpg" },
  { id: "hero-anime-tokyo", label: "Anime Tokyo Sunset", preview: "/themes/anime-tokyo-sunset.jpg" },
  { id: "hero-anime-street", label: "Anime Street", preview: "/themes/anime-street.jpg" },
  { id: "hero-liquid-glass-3", label: "Liquid Glass III", preview: null, description: "Vibrant gradient animation", isVideo: "/themes/liquid-glass-3.webm" },
  { id: "hero-liquid-glass-4", label: "Liquid Glass IV", preview: null, description: "Flowing color gradient", isVideo: "/themes/liquid-glass-4.webm" },
];

export default function Themes() {
  const [selectedTheme, setSelectedTheme] = useState("none");
  const [particlesEnabled, setParticlesEnabled] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("selected-shader");
    if (saved) setSelectedTheme(saved);
    const savedParticles = localStorage.getItem("particles-enabled");
    if (savedParticles) setParticlesEnabled(savedParticles === "true");
  }, []);

  const handleThemeChange = (themeId: string) => {
    setSelectedTheme(themeId);
    localStorage.setItem("selected-shader", themeId);
    window.dispatchEvent(new CustomEvent("shader-change", { detail: themeId }));
  };

  const handleParticlesToggle = (enabled: boolean) => {
    setParticlesEnabled(enabled);
    localStorage.setItem("particles-enabled", String(enabled));
    window.dispatchEvent(new CustomEvent("particles-change", { detail: enabled }));
  };

  const isHeroTheme = selectedTheme.startsWith("hero-");

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Palette className="h-8 w-8" />
              Theme Selector
            </h1>
            <p className="text-muted-foreground mt-1">
              Personalize your dashboard with stunning backgrounds
            </p>
          </div>
        </div>
        {isHeroTheme && (
          <div className="flex items-center gap-3 bg-card/50 backdrop-blur-sm border rounded-lg px-4 py-2">
            <Stars className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Particles</span>
            <Switch
              checked={particlesEnabled}
              onCheckedChange={handleParticlesToggle}
            />
          </div>
        )}
      </div>

      <Tabs defaultValue="backgrounds" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="backgrounds" className="flex items-center gap-2">
            <Image className="h-4 w-4" />
            Backgrounds
          </TabsTrigger>
          <TabsTrigger value="effects" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Effects
          </TabsTrigger>
        </TabsList>

        <TabsContent value="backgrounds" className="mt-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {heroThemes.map((theme, index) => (
              <motion.div
                key={theme.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  className={`cursor-pointer overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-xl ${
                    selectedTheme === theme.id
                      ? "ring-2 ring-primary shadow-lg shadow-primary/20"
                      : "hover:ring-1 hover:ring-muted-foreground/20"
                  }`}
                  onClick={() => handleThemeChange(theme.id)}
                >
                  <CardContent className="p-0 relative">
                    <div className="aspect-video relative overflow-hidden">
                      {(theme as any).isVideo ? (
                        <video
                          src={(theme as any).isVideo}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : theme.preview ? (
                        <img
                          src={theme.preview}
                          alt={theme.label}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#0F1115] flex items-center justify-center">
                          <div className="text-center">
                            <div className="w-10 h-10 mx-auto mb-2 rounded-lg bg-[#4C8DFF]/20 flex items-center justify-center">
                              <Sparkles className="h-5 w-5 text-[#4C8DFF]" />
                            </div>
                            <span className="text-xs text-[#A1A6B3]">{(theme as any).description || "Solid Theme"}</span>
                          </div>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      {selectedTheme === theme.id && (
                        <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="p-3 text-center">
                      <p className="font-medium text-sm truncate">{theme.label}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="effects" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {shaderEffects.map((effect, index) => (
              <motion.div
                key={effect.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card
                  className={`cursor-pointer transition-all duration-300 hover:scale-105 ${
                    selectedTheme === effect.id
                      ? "ring-2 ring-primary shadow-lg shadow-primary/20"
                      : "hover:ring-1 hover:ring-muted-foreground/20"
                  }`}
                  onClick={() => handleThemeChange(effect.id)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                        <Sparkles className="h-6 w-6 text-primary" />
                      </div>
                      {selectedTheme === effect.id && (
                        <div className="bg-primary text-primary-foreground rounded-full p-1">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <h3 className="font-semibold text-lg">{effect.label}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {effect.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Card className="bg-muted/30">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Pro Tip</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Enable the particle effect overlay on hero backgrounds for an extra layer of visual depth. 
                The particles add a subtle, animated sparkle that enhances the premium feel of your dashboard.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
