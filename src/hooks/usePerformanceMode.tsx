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
  const [width, setWidth] = useState(window.innerWidth);
  const [reduced, setReduced] = useState(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [isPageHidden, setIsPageHidden] = useState(document.hidden);

  useEffect(() => {
    const onChange = () => setIsPageHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    const onResize = () => setWidth(window.innerWidth);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReduced(mq.matches);
    window.addEventListener("resize", onResize);
    mq.addEventListener("change", onMotion);
    return () => { document.removeEventListener("visibilitychange", onChange); window.removeEventListener("resize", onResize); mq.removeEventListener("change", onMotion); };
  }, []);

  return useMemo(() => {
    const isMobile = width < 768;
    const isTablet = width >= 768 && width < 1024;

    const prefersReducedMotion = reduced;

    // Detect low-end devices (be conservative — cheap laptops have 4 cores too)
    const nav = navigator as any;
    const cores = nav.hardwareConcurrency || 4;
    const memory = nav.deviceMemory || 4; // GB
    const isLowEnd = cores <= 4 || memory <= 4;

    // Disable heavy effects on: reduced motion, ANY mobile, OR any low-end device
    const disableHeavyEffects =
      prefersReducedMotion || isMobile || isTablet || isLowEnd;

    let particleMultiplier = 1;
    if (prefersReducedMotion) particleMultiplier = 0;
    else if (isMobile) particleMultiplier = 0;
    else if (isTablet || isLowEnd) particleMultiplier = 0.25;

    return {
      isMobile,
      isTablet,
      prefersReducedMotion,
      isPageHidden,
      isLowEnd,
      particleMultiplier,
      disableHeavyEffects,
    };
  }, [isPageHidden, width, reduced]);
}
