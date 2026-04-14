import { useState, useEffect, useMemo } from "react";

interface PerformanceProfile {
  /** True on phones / narrow viewports */
  isMobile: boolean;
  /** True on tablets */
  isTablet: boolean;
  /** User prefers reduced motion */
  prefersReducedMotion: boolean;
  /** Page is currently hidden (background tab) */
  isPageHidden: boolean;
  /** Estimated low-end device (few cores / low memory) */
  isLowEnd: boolean;
  /** Recommended particle count multiplier 0–1 */
  particleMultiplier: number;
  /** Whether heavy shaders (WebGL, canvas) should be disabled */
  disableHeavyEffects: boolean;
}

export function usePerformanceMode(): PerformanceProfile {
  const [isPageHidden, setIsPageHidden] = useState(document.hidden);

  useEffect(() => {
    const onChange = () => setIsPageHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return useMemo(() => {
    const width = window.innerWidth;
    const isMobile = width < 768;
    const isTablet = width >= 768 && width < 1024;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Detect low-end devices
    const nav = navigator as any;
    const cores = nav.hardwareConcurrency || 4;
    const memory = nav.deviceMemory || 4; // GB
    const isLowEnd = cores <= 2 || memory <= 2;

    const disableHeavyEffects =
      prefersReducedMotion || (isMobile && isLowEnd);

    let particleMultiplier = 1;
    if (prefersReducedMotion) particleMultiplier = 0;
    else if (isMobile && isLowEnd) particleMultiplier = 0;
    else if (isMobile) particleMultiplier = 0.3;
    else if (isTablet) particleMultiplier = 0.5;
    else if (isLowEnd) particleMultiplier = 0.4;

    return {
      isMobile,
      isTablet,
      prefersReducedMotion,
      isPageHidden,
      isLowEnd,
      particleMultiplier,
      disableHeavyEffects,
    };
  }, [isPageHidden]);
}
