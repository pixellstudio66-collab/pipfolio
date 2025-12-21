"use client";

import { motion } from "framer-motion";
import clsx from "clsx";
import { useState, useEffect } from "react";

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

const AnimatedGrid = () => (
  <motion.div
    className="absolute inset-0 opacity-20"
    initial={{ opacity: 0 }}
    animate={{ opacity: 0.2 }}
    transition={{ duration: 1 }}
  >
    <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--muted)/0.1)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--muted)/0.1)_1px,transparent_1px)] bg-[size:80px_80px]" />
  </motion.div>
);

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
      <AnimatedGrid />
      
      <div className="absolute inset-0 flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className={clsx(
              "absolute rounded-full border-2",
              variantStyles.border[i]
            )}
            style={{
              width: `${(i + 1) * 300}px`,
              height: `${(i + 1) * 300}px`,
            }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{
              opacity: 1,
              scale: 1,
              rotate: i % 2 === 0 ? 360 : -360,
            }}
            transition={{
              opacity: { duration: 0.5, delay: i * 0.2 },
              scale: { duration: 0.5, delay: i * 0.2 },
              rotate: {
                duration: 20 + i * 10,
                repeat: Infinity,
                ease: "linear",
              },
            }}
          >
            <div
              className={clsx(
                "absolute inset-0 rounded-full bg-gradient-to-br to-transparent opacity-30",
                variantStyles.gradient
              )}
            />
          </motion.div>
        ))}
      </div>

      {/* Decorative floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className={clsx(
              "absolute w-1 h-1 rounded-full",
              i % 3 === 0 ? "bg-primary/40" : i % 3 === 1 ? "bg-secondary/40" : "bg-accent/40"
            )}
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.2, 0.8, 0.2],
              scale: [1, 1.5, 1],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* Gradient overlays */}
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
