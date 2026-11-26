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

import { backgroundCatalog, effectCatalog, normalizeBackground } from '@/lib/themeCatalog';
const signatureThemes = effectCatalog.filter(t => t.id === 'pipfolio-neon');
const shaders = effectCatalog.filter(t => t.id !== 'pipfolio-neon');
const heroBackgrounds = backgroundCatalog;

export function ShaderSelector() {
  const [selectedShader, setSelectedShader] = useState("none");
  const [particlesEnabled, setParticlesEnabled] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("selected-shader");
    if (saved) {
      setSelectedShader(normalizeBackground(saved));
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
