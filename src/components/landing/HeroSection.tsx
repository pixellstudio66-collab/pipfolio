import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, ShieldCheck, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useState } from "react";
import { JellyBlobMascot, BlobSpeech, type JellyBlobMood } from "feral-blob";
import "feral-blob/blob.css";

export const HeroSection = () => {
  const [mood, setMood] = useState<JellyBlobMood>("happy");

  return (
    <section className="relative min-h-[92vh] flex items-center justify-center pt-20 overflow-hidden">
      {/* Ambient field */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 left-1/3 w-[42rem] h-[42rem] bg-primary/20 rounded-full blur-[140px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[30rem] h-[30rem] bg-accent/15 rounded-full blur-[120px] animate-pulse delay-1000" />
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse at 50% 30%, black 20%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 30%, black 20%, transparent 72%)",
          }}
        />
      </div>

      <div className="relative z-10 container mx-auto px-4 lg:pl-20">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-12 items-center max-w-6xl mx-auto">
          {/* Copy */}
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="space-y-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium tracking-wide bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                The AI-powered trader operating system
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]">
              <span className="text-foreground">Trade like a system.</span>
              <br />
              <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
                Think like a pro.
              </span>
            </h1>

            <p className="text-base md:text-lg text-muted-foreground max-w-xl leading-relaxed">
              Auto-sync your MT4/MT5 account, journal every fill, replay any trade candle by candle, and let the
              behavioural engine tell you exactly what your edge — and your leak — really is.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="text-base px-7 py-6 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/25 transition-all hover:scale-[1.03]"
                >
                  Start trading smarter
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <Link to="/auth">
                <Button size="lg" variant="outline" className="text-base px-7 py-6 border-border/50 hover:border-primary/50">
                  Sign in
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-5 pt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-primary" /> 30s broker sync</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-success" /> Investor-password safe</span>
              <span className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-accent" /> AI post-mortem on every trade</span>
            </div>
          </motion.div>

          {/* Mascot + live tiles */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="relative rounded-3xl border border-border/50 bg-card/50 backdrop-blur-xl p-6 shadow-2xl shadow-primary/10"
          >
            <div className="flex flex-col items-center gap-2">
              <BlobSpeech mood={mood} messages={{ happy: "Your edge is showing.", angry: "Easy on the size!", hmm: "Let me read your journal..." }} />
              <div className="w-48 [&>svg]:w-full [&>svg]:h-auto" onMouseEnter={() => setMood("hmm")} onMouseLeave={() => setMood("happy")}>
                <JellyBlobMascot mood={mood} onOverpoke={() => setMood("angry")} />
              </div>
              <p className="text-[11px] text-muted-foreground">Meet your AI coach — go on, poke it</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-6">
              {[
                { l: "Net P&L", v: "+$18,420", c: "text-success" },
                { l: "Win rate", v: "64.2%", c: "text-primary" },
                { l: "Profit factor", v: "2.31", c: "text-foreground" },
                { l: "Discipline", v: "8.6/10", c: "text-accent" },
              ].map((s, i) => (
                <motion.div
                  key={s.l}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 + i * 0.08 }}
                  className="rounded-xl border border-border/40 bg-background/40 p-3"
                >
                  <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70">{s.l}</p>
                  <p className={`text-lg font-semibold mt-0.5 tabular-nums ${s.c}`}>{s.v}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
