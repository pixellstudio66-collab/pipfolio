/**
 * Pipfolio Neon — signature theme background.
 * Deep luxury purple radial gradient + soft drifting glows.
 * Premium fintech / Apple Vision Pro / Arc Browser aesthetic.
 * Particles intentionally disabled per design — pure glass + glow only.
 */
export function PipfolioBackground() {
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
      {/* Layer 5: top vignette for content readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30" />
    </div>
  );
}
