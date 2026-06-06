import { useEffect, useRef } from "react";

/**
 * Pipfolio Neon — signature theme background.
 * Deep luxury purple radial gradient + animated drifting glows + floating particles.
 * Premium fintech / Apple Vision Pro / Arc Browser aesthetic.
 */
export function PipfolioBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const PARTICLE_COUNT = Math.min(
      70,
      Math.floor((w * h) / 28000)
    );

    type P = { x: number; y: number; vx: number; vy: number; r: number; a: number };
    const particles: P[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -0.05 - Math.random() * 0.12,
      r: 0.6 + Math.random() * 1.6,
      a: 0.25 + Math.random() * 0.5,
    }));

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
        g.addColorStop(0, `rgba(216, 180, 254, ${p.a})`);
        g.addColorStop(1, `rgba(168, 85, 247, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      {/* Layer 1: deep purple radial gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% -10%, #1B0A3A 0%, #0A0617 45%, #05010D 100%)",
        }}
      />
      {/* Layer 2: massive blurred purple glow */}
      <div
        className="absolute left-1/2 top-[-20%] h-[80vh] w-[80vh] -translate-x-1/2 rounded-full opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(168,85,247,0.55) 0%, rgba(147,51,234,0.25) 40%, transparent 70%)",
        }}
      />
      {/* Layer 3: drifting accent glows */}
      <div
        className="absolute left-[-10%] top-[40%] h-[60vh] w-[60vh] rounded-full opacity-40 blur-3xl pipfolio-drift-a"
        style={{
          background:
            "radial-gradient(circle, rgba(192,132,252,0.45) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute right-[-10%] bottom-[-10%] h-[55vh] w-[55vh] rounded-full opacity-35 blur-3xl pipfolio-drift-b"
        style={{
          background:
            "radial-gradient(circle, rgba(147,51,234,0.55) 0%, transparent 70%)",
        }}
      />
      {/* Layer 4: subtle grain / noise overlay via dot pattern */}
      <div
        className="absolute inset-0 opacity-[0.04] mix-blend-overlay"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "3px 3px",
        }}
      />
      {/* Layer 5: animated particles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* Layer 6: top vignette for content readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30" />
    </div>
  );
}
