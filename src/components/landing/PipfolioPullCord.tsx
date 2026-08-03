import { PullCord } from "pullcord";
import "pullcord/pullcord.css";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

/**
 * Ceiling pull-cord that flips the Pipfolio theme.
 * Positioned via CSS custom properties on the wrapper.
 */
export const PipfolioPullCord = () => {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const isDark = theme !== "light";

  return (
    <div
      style={
        {
          "--pullcord-top": "0px",
          "--pullcord-right": "6rem",
          "--pullcord-z": 40,
          "--pullcord-ink": "hsl(var(--primary) / 0.45)",
        } as React.CSSProperties
      }
    >
      <PullCord
        onPull={() => setTheme(isDark ? "light" : "dark")}
        pulled={!isDark}
        ariaLabel="Toggle Pipfolio theme"
        config={{ gravity: 1250, damping: 0.94, iterations: 20, stretchMax: 26 }}
      />
    </div>
  );
};
