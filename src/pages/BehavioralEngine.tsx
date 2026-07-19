import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { PageHeader } from "@/components/PageHeader";
import { useTrades } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Brain, Moon, Zap, Heart, Focus, ShieldCheck, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Checkin {
  id: string;
  checkin_date: string;
  sleep_hours: number | null;
  mood: number | null;
  stress: number | null;
  energy: number | null;
  focus: number | null;
  confidence: number | null;
  notes: string | null;
}

const DIMENSIONS: ReadonlyArray<{ key: "mood" | "stress" | "energy" | "focus" | "confidence"; label: string; icon: any; color: string; invert?: boolean }> = [
  { key: "mood", label: "Mood", icon: Heart, color: "text-pink-400" },
  { key: "stress", label: "Stress", icon: ShieldCheck, color: "text-amber-400", invert: true },
  { key: "energy", label: "Energy", icon: Zap, color: "text-emerald-400" },
  { key: "focus", label: "Focus", icon: Focus, color: "text-blue-400" },
  { key: "confidence", label: "Confidence", icon: Brain, color: "text-purple-400" },
];

function todayISO() { return new Date().toISOString().slice(0, 10); }

function BehavioralContent() {
  const { trades } = useTrades();
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";

  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ sleep_hours: 7, mood: 6, stress: 4, energy: 6, focus: 6, confidence: 6, notes: "" });

  useEffect(() => {
    (async () => {
      const { data, error } = await (supabase.from as any)("behavioral_checkins")
        .select("*").order("checkin_date", { ascending: false }).limit(180);
      if (error) toast.error("Could not load check-ins");
      else {
        setCheckins((data as Checkin[]) ?? []);
        const today = (data as Checkin[])?.find((c) => c.checkin_date === todayISO());
        if (today) setForm({
          sleep_hours: today.sleep_hours ?? 7,
          mood: today.mood ?? 6, stress: today.stress ?? 4,
          energy: today.energy ?? 6, focus: today.focus ?? 6,
          confidence: today.confidence ?? 6, notes: today.notes ?? "",
        });
      }
      setLoading(false);
    })();
  }, []);

  async function submit() {
    setSaving(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) { toast.error("Sign in first"); setSaving(false); return; }
    const payload = { user_id: u.user.id, checkin_date: todayISO(), ...form };
    const { data, error } = await (supabase.from as any)("behavioral_checkins")
      .upsert(payload, { onConflict: "user_id,checkin_date" }).select().single();
    if (error) toast.error(error.message);
    else {
      toast.success("Check-in saved");
      setCheckins((prev) => [data as Checkin, ...prev.filter((c) => c.checkin_date !== todayISO())]);
    }
    setSaving(false);
  }

  // Correlation: for each dimension, split trade days by low/high dimension and compare win rate
  const correlations = useMemo(() => {
    const byDate = new Map<string, Checkin>();
    checkins.forEach((c) => byDate.set(c.checkin_date, c));

    const rows = DIMENSIONS.map(({ key, label, invert }) => {
      const lowResults: number[] = []; // pnl per trade on "low" days
      const highResults: number[] = [];
      const lowWins: number[] = []; const highWins: number[] = [];

      for (const t of trades) {
        if (t.exit_price === null) continue;
        const date = t.entry_date.slice(0, 10);
        const c = byDate.get(date);
        const v = c ? (c as any)[key] : null;
        if (v === null || v === undefined) continue;
        const pnl = calculateTradeMetrics(t).pnlNet;
        const isLow = invert ? v >= 6 : v <= 5;
        if (isLow) { lowResults.push(pnl); lowWins.push(pnl > 0 ? 1 : 0); }
        else { highResults.push(pnl); highWins.push(pnl > 0 ? 1 : 0); }
      }
      const wr = (arr: number[]) => (arr.length ? (arr.reduce((s, v) => s + v, 0) / arr.length) * 100 : 0);
      return {
        key, label,
        lowN: lowResults.length, highN: highResults.length,
        lowWR: wr(lowWins), highWR: wr(highWins),
        lift: wr(highWins) - wr(lowWins),
      };
    });

    // Sleep correlation
    let sleepLowWR = 0, sleepHighWR = 0, sLowN = 0, sHighN = 0;
    const sLow: number[] = []; const sHigh: number[] = [];
    for (const t of trades) {
      if (t.exit_price === null) continue;
      const c = byDate.get(t.entry_date.slice(0, 10));
      if (!c?.sleep_hours) continue;
      const pnl = calculateTradeMetrics(t).pnlNet;
      if (c.sleep_hours < 6) { sLow.push(pnl > 0 ? 1 : 0); sLowN++; }
      else if (c.sleep_hours >= 7) { sHigh.push(pnl > 0 ? 1 : 0); sHighN++; }
    }
    sleepLowWR = sLow.length ? (sLow.reduce((s, v) => s + v, 0) / sLow.length) * 100 : 0;
    sleepHighWR = sHigh.length ? (sHigh.reduce((s, v) => s + v, 0) / sHigh.length) * 100 : 0;

    return { dims: rows, sleep: { lowN: sLowN, highN: sHighN, lowWR: sleepLowWR, highWR: sleepHighWR } };
  }, [checkins, trades]);

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <PageHeader title="Behavioral Engine" subtitle="Track the trader, not just the trades" />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">

          {/* Daily check-in */}
          <Card className="border-white/10 bg-gradient-to-br from-white/[0.04] to-transparent backdrop-blur-xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white/95">Daily check-in</h2>
                <p className="text-xs text-white/50">30 seconds — your future self will thank you</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Sleep */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-white/70">
                  <Moon className="w-4 h-4" /> Sleep last night
                  <span className="ml-auto text-lg font-bold text-white tabular-nums">{form.sleep_hours}h</span>
                </Label>
                <Slider value={[form.sleep_hours]} min={0} max={12} step={0.5}
                  onValueChange={([v]) => setForm({ ...form, sleep_hours: v })} />
              </div>

              {DIMENSIONS.map(({ key, label, icon: Icon, color }) => (
                <div key={key} className="space-y-2">
                  <Label className="flex items-center gap-2 text-white/70">
                    <Icon className={cn("w-4 h-4", color)} /> {label}
                    <span className="ml-auto text-lg font-bold text-white tabular-nums">{(form as any)[key]}/10</span>
                  </Label>
                  <Slider value={[(form as any)[key]]} min={1} max={10} step={1}
                    onValueChange={([v]) => setForm({ ...form, [key]: v })} />
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2">
              <Label className="text-white/70 text-xs">Notes (optional)</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="How are you feeling about markets today?" className="bg-black/40 border-white/10" />
            </div>

            <div className="flex justify-end mt-5">
              <Button onClick={submit} disabled={saving}>{saving ? "Saving…" : "Save today's check-in"}</Button>
            </div>
          </Card>

          {/* Correlations */}
          <section>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3">AI Correlations</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Sleep card */}
              <Card className="border-white/10 bg-black/30 backdrop-blur-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Moon className="w-4 h-4 text-blue-400" />
                  <span className="text-sm font-semibold text-white/90">Sleep &lt;6h vs ≥7h</span>
                </div>
                {correlations.sleep.lowN + correlations.sleep.highN < 3 ? (
                  <p className="text-xs text-white/40">Not enough matched data yet.</p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-white/40">&lt;6h ({correlations.sleep.lowN})</div>
                        <div className="text-2xl font-bold text-red-400 tabular-nums">{correlations.sleep.lowWR.toFixed(0)}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-white/40">≥7h ({correlations.sleep.highN})</div>
                        <div className="text-2xl font-bold text-emerald-400 tabular-nums">{correlations.sleep.highWR.toFixed(0)}%</div>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/5 text-xs text-white/60">
                      Win rate lift: <span className={cn("font-bold", correlations.sleep.highWR > correlations.sleep.lowWR ? "text-emerald-400" : "text-red-400")}>
                        {(correlations.sleep.highWR - correlations.sleep.lowWR).toFixed(0)}%
                      </span>
                    </div>
                  </>
                )}
              </Card>

              {correlations.dims.map((d) => {
                const meta = DIMENSIONS.find((x) => x.key === d.key)!;
                const Icon = meta.icon;
                const hasData = d.lowN + d.highN >= 3;
                return (
                  <Card key={d.key} className="border-white/10 bg-black/30 backdrop-blur-xl p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Icon className={cn("w-4 h-4", meta.color)} />
                      <span className="text-sm font-semibold text-white/90">{d.label} correlation</span>
                    </div>
                    {!hasData ? (
                      <p className="text-xs text-white/40">Log more check-ins on trading days.</p>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40">Low ({d.lowN})</div>
                            <div className="text-2xl font-bold text-red-400 tabular-nums">{d.lowWR.toFixed(0)}%</div>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40">High ({d.highN})</div>
                            <div className="text-2xl font-bold text-emerald-400 tabular-nums">{d.highWR.toFixed(0)}%</div>
                          </div>
                        </div>
                        <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-2 text-xs text-white/60">
                          {d.lift >= 0 ? <TrendingUp className="w-3 h-3 text-emerald-400" /> : <TrendingDown className="w-3 h-3 text-red-400" />}
                          <span className={cn("font-bold", d.lift >= 0 ? "text-emerald-400" : "text-red-400")}>
                            {d.lift >= 0 ? "+" : ""}{d.lift.toFixed(0)}%
                          </span>
                          win rate difference
                        </div>
                      </>
                    )}
                  </Card>
                );
              })}
            </div>
          </section>

          {loading && <div className="text-center text-white/40 text-sm">Loading history…</div>}
          {!loading && (
            <div className="text-xs text-white/40 text-center">
              {checkins.length} historical check-ins · Log daily to unlock full correlations
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function BehavioralEngine() {
  return (
    <SidebarStateProvider>
      <BehavioralContent />
    </SidebarStateProvider>
  );
}
