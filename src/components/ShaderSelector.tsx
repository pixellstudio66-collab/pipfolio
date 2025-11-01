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
  { id: "none", label: "🚫 No Shader", icon: "🚫" },
  { id: "dot-shader", label: "✨ Dot Shader (Interactive)", icon: "✨" },
  { id: "warp-shader", label: "🎭 Warp Shader (Fluid)", icon: "🎭" },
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

  const currentShader = shaders.find(s => s.id === selectedShader) || shaders[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Sparkles className="h-[1.2rem] w-[1.2rem]" />
          <span className="sr-only">Select shader</span>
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
