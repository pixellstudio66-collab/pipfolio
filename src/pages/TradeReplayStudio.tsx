import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Play, Pause, RotateCcw, MessageSquarePlus, Trash2, Film } from "lucide-react";
import { useTrades } from "@/hooks/useTrades";
import { calculatePnL } from "@/utils/pnlCalculator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";
import { motion } from "framer-motion";

interface Annotation {
  id: string;
  timestamp_ms: number;
  kind: string;
  note: string | null;
}

const MISTAKE_KINDS = ["Late entry", "Moved SL", "Cut winner early", "Overheld loser", "Broke rules", "Good execution"];

const Inner = () => {
  const { isCollapsed } = useSidebarState();
  const { tradeId } = useParams();
  const { trades } = useTrades();
  const trade = trades.find(t => t.id === tradeId);

  const [t, setT] = useState<number[]>([0]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [notes, setNotes] = useState<Annotation[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newKind, setNewKind] = useState(MISTAKE_KINDS[0]);
  const timerRef = useRef<number | null>(null);

  // Fetch annotations
  useEffect(() => {
    if (!tradeId) return;
    (async () => {
      const { data, error } = await (supabase as any)
        .from("trade_annotations").select("*").eq("trade_id", tradeId)
        .order("timestamp_ms", { ascending: true });
      if (!error && data) setNotes(data);
    })();
  }, [tradeId]);

  // Playback loop
  useEffect(() => {
    if (!playing) { if (timerRef.current) window.clearInterval(timerRef.current); return; }
    timerRef.current = window.setInterval(() => {
      setT(v => {
        const nv = v[0] + 1 * speed;
        if (nv >= 100) { setPlaying(false); return [100]; }
        return [nv];
      });
    }, 100);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [playing, speed]);

  const currentPct = t[0] / 100;

  // Build synthetic playback timeline: entry -> exit line interpolation
  const timeline = useMemo(() => {
    if (!trade) return [];
    const steps = 50;
    const entry = trade.entry_price;
    const exit = trade.exit_price ?? trade.entry_price;
    const dir = trade.position_type === "short" ? -1 : 1;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const p = i / steps;
      // simulated wobble
      const noise = Math.sin(i * 0.7) * Math.abs(exit - entry) * 0.15;
      const price = entry + (exit - entry) * p + noise * (p < 1 ? 1 : 0);
      const openPnl = trade.exit_price != null
        ? calculatePnL({ instrument: trade.instrument, direction: (trade.position_type as any) || "long", entryPrice: entry, exitPrice: price, lots: trade.position_size, fees: 0 }).grossPnL
        : 0;
      const risk = trade.stop_loss ? Math.abs(entry - trade.stop_loss) * trade.position_size : 1;
      const rMultiple = risk > 0 && trade.stop_loss ? ((price - entry) * dir) / (entry - trade.stop_loss) * (dir === 1 ? -1 : 1) : 0;
      return { i, pct: p * 100, price: Number(price.toFixed(5)), openPnl: Number(openPnl.toFixed(2)), r: Number(rMultiple.toFixed(2)) };
    });
  }, [trade]);

  const currentPoint = timeline[Math.min(Math.round(currentPct * (timeline.length - 1)), timeline.length - 1)];

  const shots = useMemo(() => [trade?.screenshot_before, trade?.screenshot_after].filter(Boolean) as string[], [trade]);
  const activeShot = shots[Math.min(Math.floor(currentPct * shots.length), Math.max(0, shots.length - 1))];

  const addNote = async () => {
    if (!tradeId) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Sign in first"); return; }
    const { data, error } = await (supabase as any).from("trade_annotations").insert([{
      user_id: user.id, trade_id: tradeId, timestamp_ms: Math.round(t[0]), kind: newKind, note: newNote || null,
    }]).select().single();
    if (error) { toast.error(error.message); return; }
    setNotes(n => [...n, data].sort((a, b) => a.timestamp_ms - b.timestamp_ms));
    setNewNote("");
    toast.success("Annotation pinned");
  };

  const removeNote = async (id: string) => {
    const { error } = await (supabase as any).from("trade_annotations").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setNotes(n => n.filter(x => x.id !== id));
  };

  if (!trade) {
    return (
      <div className="min-h-screen bg-background">
        <NotionSidebar />
        <main style={{ marginLeft: isCollapsed ? 64 : 260 }} className="p-6">
          <p className="text-muted-foreground">Trade not found.</p>
          <Link to="/journal" className="text-[#A855F7] underline text-sm">Back to journal</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: isCollapsed ? 64 : 260 }} className="transition-all duration-300 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-4 flex items-center gap-3">
            <Link to={`/journal/${trade.id}`}>
              <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4 mr-1" /> Back</Button>
            </Link>
            <div className="p-2 rounded-xl bg-gradient-to-br from-[#6D28FF] to-[#A855F7] shadow-[0_0_20px_rgba(168,85,247,0.5)]">
              <Film className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold obsidian-gradient-text">Trade Replay Studio</h1>
              <p className="text-xs text-muted-foreground">{trade.instrument} · {trade.position_type?.toUpperCase()} · {trade.entry_date}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              <Card className="p-5 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-bold obsidian-gradient-text">Price + Risk Timeline</h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Price</span>
                    <span className="kpi-num text-white font-bold">{currentPoint?.price}</span>
                    <span className="text-muted-foreground">P&L</span>
                    <span className={`kpi-num font-bold ${currentPoint?.openPnl >= 0 ? "text-[#00FF99]" : "text-[#FF4D6D]"}`}>
                      ${currentPoint?.openPnl.toFixed(2)}
                    </span>
                    <span className="text-muted-foreground">R</span>
                    <span className={`kpi-num font-bold ${currentPoint?.r >= 0 ? "text-[#00FF99]" : "text-[#FF4D6D]"}`}>
                      {currentPoint?.r.toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="h-[280px]">
                  <ResponsiveContainer>
                    <LineChart data={timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="pct" stroke="rgba(255,255,255,0.4)" fontSize={10} tickFormatter={v => `${v.toFixed(0)}%`} />
                      <YAxis yAxisId="l" stroke="#A855F7" fontSize={10} />
                      <YAxis yAxisId="r" orientation="right" stroke="#00FF99" fontSize={10} />
                      <Tooltip contentStyle={{ background: "rgba(10,10,18,0.95)", border: "1px solid rgba(168,85,247,0.35)", borderRadius: 8, fontSize: 12 }} />
                      <Line yAxisId="l" type="monotone" dataKey="price" stroke="#A855F7" strokeWidth={2} dot={false} />
                      <Line yAxisId="r" type="monotone" dataKey="openPnl" stroke="#00FF99" strokeWidth={2} dot={false} strokeDasharray="4 4" />
                      {currentPoint && <ReferenceDot yAxisId="l" x={currentPoint.pct} y={currentPoint.price} r={6} fill="#fff" stroke="#A855F7" strokeWidth={2} />}
                      {notes.map(n => {
                        const pt = timeline.find(p => Math.abs(p.pct - n.timestamp_ms) < 1);
                        return pt ? <ReferenceDot key={n.id} yAxisId="l" x={pt.pct} y={pt.price} r={5} fill="#FFA500" stroke="#fff" strokeWidth={1} /> : null;
                      })}
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 space-y-3">
                  <Slider value={t} onValueChange={setT} min={0} max={100} step={0.5} />
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => setPlaying(p => !p)} className="bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white">
                        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setT([0]); setPlaying(false); }}>
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                      {[0.5, 1, 2].map(s => (
                        <Button key={s} size="sm" variant={speed === s ? "default" : "outline"} onClick={() => setSpeed(s)} className="w-11 text-xs">
                          {s}x
                        </Button>
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground kpi-num">{t[0].toFixed(0)}%</span>
                  </div>
                </div>
              </Card>

              {activeShot && (
                <Card className="p-3 border-white/5 bg-black/40 backdrop-blur-sm">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Screenshot at {t[0].toFixed(0)}%</div>
                  <motion.img
                    key={activeShot}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    src={activeShot} alt="chart" className="w-full rounded-lg border border-white/10 max-h-[420px] object-contain"
                  />
                </Card>
              )}
            </div>

            <Card className="p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
              <h3 className="text-sm font-bold mb-3 obsidian-gradient-text flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-[#C4B5FD]" /> Mistake Review
              </h3>
              <div className="space-y-2 mb-3">
                <div className="flex flex-wrap gap-1">
                  {MISTAKE_KINDS.map(k => (
                    <button key={k} onClick={() => setNewKind(k)}
                      className={`px-2 py-1 rounded text-[10px] border ${newKind === k ? "bg-[#A855F7]/25 border-[#A855F7]/50 text-white" : "border-white/10 text-muted-foreground"}`}>
                      {k}
                    </button>
                  ))}
                </div>
                <Input value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Optional note…" className="text-sm" />
                <Button size="sm" onClick={addNote} className="w-full bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white">
                  Pin at {t[0].toFixed(0)}%
                </Button>
              </div>
              <div className="space-y-1.5 max-h-[380px] overflow-y-auto">
                {notes.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-6">No annotations yet</p>
                ) : notes.map(n => (
                  <div key={n.id} className="p-2 rounded-md bg-black/40 border border-white/5 group">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] kpi-num text-[#FFA500] font-bold">{n.timestamp_ms}%</span>
                        <span className="text-[11px] font-semibold text-white">{n.kind}</span>
                      </div>
                      <button onClick={() => removeNote(n.id)} className="opacity-0 group-hover:opacity-100 transition">
                        <Trash2 className="w-3 h-3 text-[#FF4D6D]" />
                      </button>
                    </div>
                    {n.note && <p className="text-xs text-muted-foreground mt-1">{n.note}</p>}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default function TradeReplayStudio() {
  return <SidebarStateProvider><Inner /></SidebarStateProvider>;
}
