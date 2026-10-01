import { useTheme } from "next-themes";
import { useEffect, useState, Suspense, lazy } from "react";
import { ParticleEffect } from "@/components/ui/particle-effect";
import { BackgroundCircles, CircleVariant } from "@/components/ui/background-circles";
import { usePerformanceMode } from "@/hooks/usePerformanceMode";
import grapeDusk from "@/assets/grape-dusk.mp4.asset.json";

const DotScreenShader = lazy(() => 
  import("@/components/ui/dot-shader-background").then(mod => ({ default: mod.DotScreenShader }))
);

const WarpShader = lazy(() => 
  import("@/components/ui/warp-shader").then(mod => ({ default: mod.WarpShader }))
);

const FallingPattern = lazy(() => 
  import("@/components/ui/falling-pattern").then(mod => ({ default: mod.FallingPattern }))
);

const CanvasTrails = lazy(() => 
  import("@/components/ui/canvas-trails").then(mod => ({ default: mod.CanvasTrails }))
);

const PipfolioBackground = lazy(() =>
  import("@/components/ui/pipfolio-background").then(mod => ({ default: mod.PipfolioBackground }))
);

const NeonNebula = lazy(() =>
  import("@/components/ui/neon-nebula").then(mod => ({ default: mod.AsciiArt }))
);


const circlesVariantMap: Record<string, CircleVariant> = {
  "circles-emerald": "primary",
  "circles-violet": "secondary",
  "circles-orange": "tertiary",
  "circles-purple": "quaternary",
  "circles-red": "quinary",
  "circles-blue": "senary",
};

const themeVideos: Record<string, string> = {};

const heroVideos: Record<string, string> = {
  "hero-grape-dusk": grapeDusk.url,
  "hero-liquid-glass-1": "/themes/liquid-glass-1.webm",
  "hero-liquid-glass-2": "/themes/liquid-glass-2.webm",
  "hero-liquid-glass-3": "/themes/liquid-glass-3.webm",
  "hero-liquid-glass-4": "/themes/liquid-glass-4.webm",
};

const heroImages: Record<string, string> = {
  "hero-horizon": "/themes/golden-horizon.jpg",
  "hero-meadow": "/themes/pink-meadow.jpg",
  "hero-moonlit": "/themes/moonlit-jungle.jpg",
  "hero-tropical": "/themes/tropical-paradise.jpg",
  "hero-storm": "/themes/storm-valley.jpg",
  "hero-twilight": "/themes/twilight-forest.jpg",
  "hero-hills": "/themes/moonlit-hills.jpg",
  "hero-rainbow": "/themes/rainbow-temple.jpg",
  "hero-temple": "/themes/asian-temple.jpg",
  "hero-anime-purple": "/themes/anime-moon-purple.jpg",
  "hero-anime-golden": "/themes/anime-moon-golden.jpg",
};

// Special solid background themes (no image)
const solidThemes: Record<string, boolean> = {};

export function ThemeBackground() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [selectedShader, setSelectedShader] = useState<string>("none");
  const [particlesEnabled, setParticlesEnabled] = useState(false);
  const { disableHeavyEffects, isMobile } = usePerformanceMode();

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("selected-shader");
    if (saved) {
      setSelectedShader(saved);
    } else {
      // Default theme — Pipfolio Neon
      setSelectedShader("hero-grape-dusk");
      localStorage.setItem("selected-shader", "hero-grape-dusk");
    }
    const savedParticles = localStorage.getItem("particles-enabled");
    if (savedParticles) {
      setParticlesEnabled(savedParticles === "true");
    }

    const handleShaderChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      setSelectedShader(customEvent.detail);
    };

    const handleParticlesChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      setParticlesEnabled(customEvent.detail);
      localStorage.setItem("particles-enabled", String(customEvent.detail));
    };

    window.addEventListener("shader-change", handleShaderChange);
    window.addEventListener("particles-change", handleParticlesChange);
    return () => {
      window.removeEventListener("shader-change", handleShaderChange);
      window.removeEventListener("particles-change", handleParticlesChange);
    };
  }, []);

  // Apply hero-theme class for glassmorphism on all shader/hero backgrounds
  useEffect(() => {
    const isHeroTheme = selectedShader?.startsWith("hero-");
    const isHeroVideo = selectedShader ? !!heroVideos[selectedShader] : false;
    const isCirclesShader = selectedShader && circlesVariantMap[selectedShader];
    const isSolidTheme = selectedShader && solidThemes[selectedShader];
    const isShader = selectedShader === "dot-shader" || selectedShader === "warp-shader" || selectedShader === "falling-pattern" || selectedShader?.startsWith("canvas-trails");
    const isPipfolio = selectedShader === "pipfolio-neon";
    const isNeonNebula = selectedShader === "neon-nebula";

    
    // Remove all theme classes first
    document.documentElement.classList.remove("hero-theme", "shader-active", "pipfolio-theme");
    
    if (isHeroTheme || isCirclesShader || isShader || isPipfolio || isNeonNebula) {
      // Apply glassmorphism for ALL shader types
      document.documentElement.classList.add("hero-theme");
      if (isShader) {
        document.documentElement.classList.add("shader-active");
      }
      if (isPipfolio) {
        document.documentElement.classList.add("pipfolio-theme");
      }
    }
    
    return () => {
      document.documentElement.classList.remove("hero-theme", "shader-active", "pipfolio-theme");
    };
  }, [selectedShader]);

  if (!mounted) {
    return null;
  }

  // On low-end mobile, skip WebGL/Canvas shaders entirely — fall back to static bg
  const isHeavyShader =
    selectedShader === "dot-shader" ||
    selectedShader === "warp-shader" ||
    selectedShader === "falling-pattern" ||
    selectedShader === "canvas-trails" ||
    selectedShader === "canvas-trails-gold";

  if (isHeavyShader && disableHeavyEffects) {
    return <div className="fixed inset-0 -z-10 bg-background" />;
  }

  // Neon Nebula — purple ASCII hero theme
  if (selectedShader === "neon-nebula") {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0a0514]">
        <Suspense fallback={<div className="absolute inset-0 bg-background" />}>
          <NeonNebula className="absolute inset-0 w-full h-full opacity-80" />
        </Suspense>
        <div className="absolute inset-0 bg-gradient-to-b from-purple-950/30 via-background/40 to-background/70 mix-blend-multiply" />
        {particlesEnabled && <ParticleEffect />}
      </div>
    );
  }

  // Pipfolio Neon signature theme
  if (selectedShader === "pipfolio-neon") {
    return (
      <Suspense fallback={<div className="fixed inset-0 -z-10 bg-background" />}>
        <PipfolioBackground />
      </Suspense>
    );
  }


  // Shader backgrounds (always render on top if selected)
  if (selectedShader === "dot-shader") {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <Suspense fallback={<div className="absolute inset-0 bg-background" />}>
          <DotScreenShader />
        </Suspense>
      </div>
    );
  }

  if (selectedShader === "warp-shader") {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <Suspense fallback={<div className="absolute inset-0 bg-background" />}>
          <WarpShader />
        </Suspense>
      </div>
    );
  }

  if (selectedShader === "falling-pattern") {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <Suspense fallback={<div className="absolute inset-0 bg-background" />}>
          <FallingPattern 
            variant="dark"
            duration={100}
            blurIntensity="0.6em"
          />
        </Suspense>
      </div>
    );
  }

  // Canvas Trails shader
  if (selectedShader === "canvas-trails") {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <Suspense fallback={<div className="absolute inset-0 bg-background" />}>
          <CanvasTrails variant="monochrome" />
        </Suspense>
      </div>
    );
  }

  if (selectedShader === "canvas-trails-gold") {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <Suspense fallback={<div className="absolute inset-0 bg-background" />}>
          <CanvasTrails variant="gold" />
        </Suspense>
      </div>
    );
  }

  // Circles shader backgrounds
  if (selectedShader && circlesVariantMap[selectedShader]) {
    return (
      <BackgroundCircles variant={circlesVariantMap[selectedShader]} />
    );
  }

  // Check if hero theme is active for particles
  const isHeroTheme = selectedShader?.startsWith("hero-");

  // Solid background themes (like AI Studio - no image needed)
  if (selectedShader && solidThemes[selectedShader]) {
    return null; // Theme is applied via CSS class, no background element needed
  }

  // Hero video backgrounds (liquid glass etc.)
  // On mobile, use a static frame instead of looping video to save battery
  if (selectedShader && heroVideos[selectedShader]) {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <video
          key={selectedShader}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-70 transition-opacity duration-1000"
          style={{ transform: "scale(1.05)" }}
          // Pause video on mobile to reduce GPU load
          ref={(el) => {
            if (el && isMobile) {
              el.addEventListener("loadeddata", () => {
                setTimeout(() => el.pause(), 2000);
              }, { once: true });
            }
          }}
        >
          <source src={heroVideos[selectedShader]} type={heroVideos[selectedShader].endsWith(".mp4") ? "video/mp4" : "video/webm"} />
        </video>
        <div className={`absolute inset-0 ${selectedShader === "hero-grape-dusk" ? "grape-dusk-veil" : "bg-gradient-to-b from-black/30 via-black/40 to-black/60"}`} />
        {particlesEnabled && <ParticleEffect />}
      </div>
    );
  }

  // Hero image backgrounds
  if (selectedShader && heroImages[selectedShader]) {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <img
          key={selectedShader}
          src={heroImages[selectedShader]}
          alt="Background"
          className="absolute inset-0 w-full h-full object-cover opacity-80 transition-opacity duration-1000"
          style={{ 
            transform: "scale(1.02)"
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/40 to-background/70" />
        {particlesEnabled && <ParticleEffect />}
      </div>
    );
  }

  // Video backgrounds (only if no shader is selected)
  if (theme && themeVideos[theme]) {
    return (
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <video
          key={theme}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          style={{ 
            filter: "blur(0px)",
            transform: "scale(1.1)"
          }}
        >
          <source src={themeVideos[theme]} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background/95" />
      </div>
    );
  }

  return null;
}
