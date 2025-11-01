import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Palette className="h-[1.2rem] w-[1.2rem]" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 max-h-[500px] overflow-y-auto">
        <DropdownMenuItem onClick={() => setTheme("light")}>
          ☀️ Light (Coral)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>
          🌙 Dark (Minimal)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-trading")}>
          📈 Trading (Blue)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-ocean")}>
          🌊 Ocean (Deep Blue)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-purple")}>
          💜 Purple Gradient
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-starfall")}>
          ⭐ Starfall (Cosmic)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-forest")}>
          🌲 Purple Forest
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-cosmic")}>
          🌌 Cosmic Flow
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-abstract")}>
          🎨 Abstract Waves
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-gradient-blue")}>
          🌀 Deep Blue Gradient
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-dot-shader")}>
          ✨ Dot Shader (Interactive)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("theme-warp-shader")}>
          🎭 Warp Shader (Fluid)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
