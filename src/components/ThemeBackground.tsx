import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const themeVideos: Record<string, string> = {
  "theme-starfall": "/themes/fuji-starfall.mov",
  "theme-forest": "/themes/purple-forest.mov",
  "theme-abstract": "/themes/abstract-waves.mp4",
  "theme-cosmic": "/themes/cosmic-flow.mp4",
  "theme-purple": "/themes/purple-gradient.mp4",
  "theme-gradient-blue": "/themes/deep-blue.mp4",
};

export function ThemeBackground() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !theme || !themeVideos[theme]) {
    return null;
  }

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
