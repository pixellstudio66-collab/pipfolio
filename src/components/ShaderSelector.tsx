import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect } from "react";

const shaders = [
  { id: "none", label: "🚫 No Effect", icon: "🚫" },
  { id: "dot-shader", label: "✨ Dot Shader (Interactive)", icon: "✨" },
  { id: "warp-shader", label: "🎭 Warp Shader (Fluid)", icon: "🎭" },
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
];

export function ShaderSelector() {
  const [selectedShader, setSelectedShader] = useState("none");

  useEffect(() => {
    const saved = localStorage.getItem("selected-shader");
    if (saved) {
      setSelectedShader(saved);
    }
  }, []);

  const handleShaderChange = (shaderId: string) => {
    setSelectedShader(shaderId);
    localStorage.setItem("selected-shader", shaderId);
    window.dispatchEvent(new CustomEvent("shader-change", { detail: shaderId }));
  };

  const allOptions = [...shaders, ...heroBackgrounds];
  const currentOption = allOptions.find(s => s.id === selectedShader) || shaders[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Sparkles className="h-[1.2rem] w-[1.2rem]" />
          <span className="sr-only">Select background</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
