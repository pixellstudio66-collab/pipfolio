"use client";

import clsx from "clsx";

interface BackgroundCirclesProps {
  className?: string;
  variant?: keyof typeof COLOR_VARIANTS;
}

const COLOR_VARIANTS = {
  primary: {
    border: [
      "border-emerald-500/60",
      "border-cyan-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-emerald-500/30",
  },
  secondary: {
    border: [
      "border-violet-500/60",
      "border-fuchsia-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-violet-500/30",
  },
  tertiary: {
    border: [
      "border-orange-500/60",
      "border-yellow-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-orange-500/30",
  },
  quaternary: {
    border: [
      "border-purple-500/60",
      "border-pink-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-purple-500/30",
  },
  quinary: {
    border: [
      "border-red-500/60",
      "border-rose-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-red-500/30",
  },
  senary: {
    border: [
      "border-blue-500/60",
      "border-sky-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-blue-500/30",
  },
  septenary: {
    border: [
      "border-gray-500/60",
      "border-gray-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-gray-500/30",
  },
  octonary: {
    border: [
      "border-red-500/60",
      "border-rose-400/50",
      "border-slate-600/30",
    ],
    gradient: "from-red-500/30",
  },
} as const;

export function BackgroundCircles({
  className,
  variant = "octonary",
}: BackgroundCirclesProps) {
  const variantStyles = COLOR_VARIANTS[variant];

  return (
    <div
      className={clsx(
        "fixed inset-0 -z-10 flex items-center justify-center overflow-hidden bg-background",
        className
      )}
    >
      {/* Grid — pure CSS, no JS */}
      <div className="absolute inset-0 opacity-20 bg-[linear-gradient(to_right,hsl(var(--muted)/0.1)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--muted)/0.1)_1px,transparent_1px)] bg-[size:80px_80px]" />

      {/* Rotating circles — CSS animation instead of framer-motion */}
      <div className="absolute inset-0 flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={clsx(
              "absolute rounded-full border-2",
              variantStyles.border[i]
            )}
            style={{
              width: `${(i + 1) * 300}px`,
              height: `${(i + 1) * 300}px`,
              animation: `bg-circle-spin ${20 + i * 10}s linear infinite ${i % 2 === 0 ? "" : "reverse"}`,
              willChange: "transform",
            }}
          >
            <div
              className={clsx(
                "absolute inset-0 rounded-full bg-gradient-to-br to-transparent opacity-30",
                variantStyles.gradient
              )}
            />
          </div>
        ))}
      </div>

      {/* 6 CSS-only floating dots instead of 20 framer-motion particles */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-primary/30"
            style={{
              left: `${15 + i * 14}%`,
              top: `${10 + (i * 17) % 80}%`,
              animation: `bg-float ${3 + i * 0.5}s ease-in-out infinite`,
              animationDelay: `${i * 0.4}s`,
            }}
          />
        ))}
      </div>

      {/* Gradient overlays — static, no animation */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className={clsx(
            "absolute -left-1/4 -top-1/4 h-[600px] w-[600px] rounded-full blur-3xl opacity-30",
            `bg-gradient-to-br ${variantStyles.gradient} to-transparent`
          )}
        />
        <div
          className={clsx(
            "absolute -right-1/4 -bottom-1/4 h-[600px] w-[600px] rounded-full blur-3xl opacity-30",
            `bg-gradient-to-tl ${variantStyles.gradient} to-transparent`
          )}
        />
      </div>
    </div>
  );
}

export type CircleVariant = keyof typeof COLOR_VARIANTS;
export const circleVariants = Object.keys(COLOR_VARIANTS) as CircleVariant[];
