import { Sparkles, Stars } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";

const signatureThemes = [
  { id: "pipfolio-neon", label: "💜 Pipfolio Neon (Signature)", icon: "💜" },
];

const shaders = [
  { id: "none", label: "🚫 No Effect", icon: "🚫" },
  { id: "dot-shader", label: "✨ Dot Shader (Interactive)", icon: "✨" },
  { id: "warp-shader", label: "🖤 Warp Shader (Dark Fluid)", icon: "🖤" },
  { id: "falling-pattern", label: "💧 Falling Pattern (Liquid Glass)", icon: "💧" },
  { id: "canvas-trails", label: "🌊 Canvas Trails (Interactive)", icon: "🌊" },
  { id: "canvas-trails-gold", label: "✨ Canvas Trails Gold", icon: "✨" },
  { id: "circles-emerald", label: "🟢 Circles Emerald", icon: "🟢" },
  { id: "circles-violet", label: "🟣 Circles Violet", icon: "🟣" },
  { id: "circles-orange", label: "🟠 Circles Orange", icon: "🟠" },
  { id: "circles-purple", label: "💜 Circles Purple", icon: "💜" },
  { id: "circles-red", label: "🔴 Circles Red", icon: "🔴" },
  { id: "circles-blue", label: "🔵 Circles Blue", icon: "🔵" },
];

const heroBackgrounds = [
  { id: "hero-mystic", label: "🌸 Mystic Forest", icon: "🌸" },
  { id: "hero-horizon", label: "🌅 Golden Horizon", icon: "🌅" },
  { id: "hero-meadow", label: "🌷 Pink Meadow", icon: "🌷" },
  { id: "hero-moonlit", label: "🌙 Moonlit Jungle", icon: "🌙" },
  { id: "hero-tropical", label: "🏝️ Tropical Paradise", icon: "🏝️" },
  { id: "hero-storm", label: "⛈️ Storm Valley", icon: "⛈️" },
  { id: "hero-twilight", label: "🌌 Twilight Forest", icon: "🌌" },
  { id: "hero-hills", label: "🌕 Moonlit Hills", icon: "🌕" },
  { id: "hero-rainbow", label: "🌈 Rainbow Temple", icon: "🌈" },
  { id: "hero-journey", label: "🌄 Golden Journey", icon: "🌄" },
  { id: "hero-crystal", label: "💎 Dark Crystal", icon: "💎" },
  { id: "hero-mclaren", label: "🏎️ McLaren Dark", icon: "🏎️" },
  { id: "hero-wolf", label: "🐺 Wolf Moon", icon: "🐺" },
  { id: "hero-peacock", label: "🦚 Peacock Cosmos", icon: "🦚" },
  { id: "hero-waves", label: "〰️ Abstract Waves", icon: "〰️" },
  { id: "hero-synthwave", label: "🌆 Synthwave Desert", icon: "🌆" },
  { id: "hero-temple", label: "⛩️ Asian Temple", icon: "⛩️" },
  { id: "hero-anime-purple", label: "🌙 Anime Moon Purple", icon: "🌙" },
  { id: "hero-anime-golden", label: "🌾 Anime Moon Golden", icon: "🌾" },
  { id: "hero-anime-violet", label: "💜 Anime Moon Violet", icon: "💜" },
  { id: "hero-anime-blue", label: "🌊 Anime Moon Blue", icon: "🌊" },
  { id: "hero-anime-clouds", label: "☁️ Anime Clouds", icon: "☁️" },
  { id: "hero-anime-city-sunset", label: "🌇 Anime City Sunset", icon: "🌇" },
  { id: "hero-anime-city-green", label: "🌳 Anime City Green", icon: "🌳" },
  { id: "hero-anime-tokyo", label: "🗼 Anime Tokyo Sunset", icon: "🗼" },
  { id: "hero-anime-street", label: "🚶 Anime Street", icon: "🚶" },
  { id: "hero-liquid-glass-3", label: "🌈 Liquid Glass III", icon: "🌈" },
  { id: "hero-liquid-glass-4", label: "💎 Liquid Glass IV", icon: "💎" },
];

export function ShaderSelector() {
  const [selectedShader, setSelectedShader] = useState("none");
  const [particlesEnabled, setParticlesEnabled] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("selected-shader");
    if (saved) {
      setSelectedShader(saved);
    }
    const savedParticles = localStorage.getItem("particles-enabled");
    if (savedParticles) {
      setParticlesEnabled(savedParticles === "true");
    }
  }, []);

  const handleShaderChange = (shaderId: string) => {
    setSelectedShader(shaderId);
    localStorage.setItem("selected-shader", shaderId);
    window.dispatchEvent(new CustomEvent("shader-change", { detail: shaderId }));
  };

  const handleParticlesToggle = (enabled: boolean) => {
    setParticlesEnabled(enabled);
    localStorage.setItem("particles-enabled", String(enabled));
    window.dispatchEvent(new CustomEvent("particles-change", { detail: enabled }));
  };

  const isHeroTheme = selectedShader.startsWith("hero-");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Sparkles className="h-[1.2rem] w-[1.2rem]" />
          <span className="sr-only">Select background</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 max-h-[70vh] overflow-y-auto">
        <DropdownMenuLabel>Signature Theme</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {signatureThemes.map((t) => (
          <DropdownMenuItem
            key={t.id}
            onClick={() => handleShaderChange(t.id)}
            className={selectedShader === t.id ? "bg-accent" : ""}
          >
            {t.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Shader Effects</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {shaders.map((shader) => (
          <DropdownMenuItem
            key={shader.id}
            onClick={() => handleShaderChange(shader.id)}
            className={selectedShader === shader.id ? "bg-accent" : ""}
          >
            {shader.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Hero Backgrounds</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {heroBackgrounds.map((bg) => (
          <DropdownMenuItem
            key={bg.id}
            onClick={() => handleShaderChange(bg.id)}
            className={selectedShader === bg.id ? "bg-accent" : ""}
          >
            {bg.label}
          </DropdownMenuItem>
        ))}
        {isHeroTheme && (
          <>
            <DropdownMenuSeparator />
            <div className="flex items-center justify-between px-2 py-2">
              <div className="flex items-center gap-2">
                <Stars className="h-4 w-4" />
                <span className="text-sm">Particles</span>
              </div>
              <Switch
                checked={particlesEnabled}
                onCheckedChange={handleParticlesToggle}
              />
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
