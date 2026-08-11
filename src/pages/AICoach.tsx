import { useMemo, useRef, useState } from "react";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Brain, Send, Sparkles, TrendingUp, AlertTriangle, Target } from "lucide-react";
import { useTrades } from "@/hooks/useTrades";
import { calculateAdvancedMetrics } from "@/utils/advancedMetrics";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { CoachBlob } from "@/components/ai/CoachBlob";

type Msg = { role: "user" | "assistant"; content: string };

const DISPOSITIONS = ["Calm", "Focused", "FOMO", "Revenge", "Tilted", "Confident"];

const Inner = () => {
  const { isCollapsed } = useSidebarState();
  const { trades } = useTrades();
  const stats = useMemo(() => calculateAdvancedMetrics(trades), [trades]);

  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "I'm your AI trading coach. I've reviewed your recent trades. Ask me anything — or use the guided journal on the right to reflect on your last session." },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [confidence, setConfidence] = useState<number[]>([7]);
  const [disposition, setDisposition] = useState<string>("");
  const [worked, setWorked] = useState("");
  const [didnt, setDidnt] = useState("");

  const insights = useMemo(() => {
    const out: { icon: JSX.Element; title: string; body: string; tone: string }[] = [];
    if (stats.totalTrades === 0) {
      out.push({ icon: <Target className="w-4 h-4" />, title: "No trades logged", body: "Log your first closed trade to unlock personalized coaching insights.", tone: "#94a3b8" });
      return out;
    }
    if (stats.winRate < 40) out.push({ icon: <AlertTriangle className="w-4 h-4" />, title: "Win rate under 40%", body: `Only ${stats.winRate.toFixed(1)}% of your trades win. Focus on setup quality over frequency.`, tone: "#FF4D6D" });
    if (stats.profitFactor < 1) out.push({ icon: <AlertTriangle className="w-4 h-4" />, title: "Losing more than winning", body: `Profit factor ${stats.profitFactor.toFixed(2)}. Cut losers faster or let winners run.`, tone: "#FF4D6D" });
    if (stats.avgRR < 1) out.push({ icon: <AlertTriangle className="w-4 h-4" />, title: "R:R below 1", body: `Average R:R of ${stats.avgRR.toFixed(2)} means each win barely covers a loss. Target 2R+ setups.`, tone: "#FFA500" });
    if (stats.maxConsecutiveLosses >= 5) out.push({ icon: <AlertTriangle className="w-4 h-4" />, title: "Loss streaks", body: `You've had ${stats.maxConsecutiveLosses} losses in a row. Consider a hard stop after 3 losing trades.`, tone: "#FFA500" });
    if (stats.winRate >= 55 && stats.profitFactor >= 1.5) out.push({ icon: <TrendingUp className="w-4 h-4" />, title: "Strong edge detected", body: `${stats.winRate.toFixed(1)}% win rate at ${stats.profitFactor.toFixed(2)} profit factor — you have a real edge. Protect it.`, tone: "#00FF99" });
    if (out.length === 0) out.push({ icon: <Sparkles className="w-4 h-4" />, title: "Steady building", body: "Metrics look stable. Focus on consistency and journaling every trade for 30 more sessions.", tone: "#C4B5FD" });
    return out;
  }, [stats]);

  const context = useMemo(() => {
    if (stats.totalTrades === 0) return "New user with zero trades.";
    return `Closed trades: ${stats.totalTrades}. Win rate: ${stats.winRate.toFixed(1)}%. Net P&L: $${stats.netProfit.toFixed(0)}. Profit factor: ${stats.profitFactor.toFixed(2)}. Avg R:R: ${stats.avgRR.toFixed(2)}. Max drawdown: $${stats.maxDrawdown.toFixed(0)} (${stats.maxDrawdownPercent.toFixed(1)}%). Max consecutive losses: ${stats.maxConsecutiveLosses}. Best day: ${stats.bestDay}. Worst day: ${stats.worstDay}. Sharpe: ${stats.sharpeRatio.toFixed(2)}.`;
  }, [stats]);

  const send = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: text }, { role: "assistant", content: "" }];
    setMessages(next);
    setStreaming(true);
    abortRef.current = new AbortController();

    try {
      const url = `${(import.meta as any).env.VITE_SUPABASE_URL}/functions/v1/ai-coach-chat`;
      const anon = (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY || (import.meta as any).env.VITE_SUPABASE_ANON_KEY;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${anon}` },
        signal: abortRef.current.signal,
        body: JSON.stringify({ messages: next.slice(0, -1), context }),
      });
      if (!res.ok || !res.body) { throw new Error(`Coach error ${res.status}`); }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistant = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const j = JSON.parse(payload);
            const delta = j.choices?.[0]?.delta?.content;
            if (delta) {
              assistant += delta;
              setMessages(m => {
                const copy = [...m];
                copy[copy.length - 1] = { role: "assistant", content: assistant };
                return copy;
              });
            }
          } catch { /* ignore */ }
        }
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setStreaming(false);
    }
  };

  const saveJournal = async () => {
    if (!worked && !didnt) { toast.error("Write at least one reflection"); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Sign in first"); return; }
    const body = `**Confidence:** ${confidence[0]}/10\n**Disposition:** ${disposition || "—"}\n\n**What worked:**\n${worked || "—"}\n\n**What didn't:**\n${didnt || "—"}`;
    const { error } = await (supabase as any).from("journal_entries").insert([{
      user_id: user.id,
      entry_date: new Date().toISOString().slice(0, 10),
      content: body,
      mood: disposition.toLowerCase() || null,
    }]);
    if (error) { toast.error(error.message); return; }
    toast.success("Reflection saved to your journal");
    setWorked(""); setDidnt(""); setDisposition("");
  };

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: isCollapsed ? 64 : 260 }} className="transition-all duration-300 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#6D28FF] to-[#A855F7] shadow-[0_0_25px_rgba(168,85,247,0.5)]">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold obsidian-gradient-text">AI Coach</h1>
              <p className="text-sm text-muted-foreground">Auto-insights · guided journaling · reflection chat</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            {insights.slice(0, 3).map((ins, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm h-full">
                  <div className="flex items-center gap-2 mb-2" style={{ color: ins.tone }}>
                    {ins.icon}
                    <span className="text-xs font-semibold uppercase tracking-wider">{ins.title}</span>
                  </div>
                  <p className="text-sm text-white/80 leading-relaxed">{ins.body}</p>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <Card className="p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm h-[560px] flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <CoachBlob
                    size={64}
                    mood={streaming ? "hmm" : "happy"}
                    nod={streaming}
                    tips={[
                      "Ask me anything about your trades.",
                      "Try: why am I losing on Mondays?",
                      "I'll cite your real numbers back to you.",
                      "Journal on the right — I'll read it.",
                    ]}
                  />
                  <h3 className="text-sm font-bold obsidian-gradient-text">Reflection Chat</h3>
                </div>
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                        m.role === "user"
                          ? "bg-gradient-to-br from-[#6D28FF] to-[#A855F7] text-white"
                          : "bg-black/40 border border-white/5 text-white/90"
                      }`}>
                        {m.content || <span className="opacity-50">…</span>}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <Textarea
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }}}
                    placeholder="Ask your coach anything…"
                    className="resize-none h-[52px]"
                  />
                  <Button onClick={send} disabled={streaming || !input.trim()} className="bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white h-[52px]">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            </div>

            <Card className="p-4 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
              <h3 className="text-sm font-bold mb-3 obsidian-gradient-text">Guided Journal</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Confidence today</span>
                    <span className="kpi-num text-[#C4B5FD] font-semibold">{confidence[0]}/10</span>
                  </div>
                  <Slider value={confidence} onValueChange={setConfidence} min={1} max={10} step={1} />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1.5">Disposition</div>
                  <div className="flex flex-wrap gap-1.5">
                    {DISPOSITIONS.map(d => (
                      <button
                        key={d}
                        onClick={() => setDisposition(d === disposition ? "" : d)}
                        className={`px-2.5 py-1 rounded-md text-xs border transition-all ${
                          disposition === d
                            ? "bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white border-transparent shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                            : "border-white/10 text-muted-foreground hover:text-white hover:border-white/20"
                        }`}
                      >{d}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">What worked</div>
                  <Textarea value={worked} onChange={e => setWorked(e.target.value)} rows={3} placeholder="One thing that went right…" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">What didn't</div>
                  <Textarea value={didnt} onChange={e => setDidnt(e.target.value)} rows={3} placeholder="One thing to fix next session…" />
                </div>
                <Button onClick={saveJournal} className="w-full bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white">
                  Save Reflection
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default function AICoach() {
  return <SidebarStateProvider><Inner /></SidebarStateProvider>;
}
