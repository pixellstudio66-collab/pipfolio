import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, MessageSquarePlus, Trash2, Film, ExternalLink } from "lucide-react";
import { useTrades } from "@/hooks/useTrades";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ReplayEngine, type ReplayTrade } from "@/components/replay/ReplayEngine";
import { TradeDoctorCard } from "@/components/ai/TradeDoctorCard";

interface Annotation {
  id: string;
  timestamp_ms: number;
  kind: string;
  note: string | null;
}

const MISTAKE_KINDS = [
  "Late entry", "Moved SL", "Cut winner early", "Overheld loser",
  "FOMO entry", "Revenge trade", "Broke rules", "Good execution",
];

const Inner = () => {
  const { isCollapsed } = useSidebarState();
  const { tradeId } = useParams();
  const { trades } = useTrades();
  const trade = trades.find((t) => t.id === tradeId);

  const [notes, setNotes] = useState<Annotation[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newKind, setNewKind] = useState(MISTAKE_KINDS[0]);

  useEffect(() => {
    if (!tradeId) return;
    (async () => {
      const { data, error } = await (supabase as any)
        .from("trade_annotations")
        .select("*")
        .eq("trade_id", tradeId)
        .order("timestamp_ms", { ascending: true });
      if (!error && data) setNotes(data);
    })();
  }, [tradeId]);

  const replayTrade = useMemo<ReplayTrade | null>(() => {
    if (!trade) return null;
    const entryMs = trade.entry_time
      ? new Date(`${trade.entry_date}T${trade.entry_time}`).getTime()
      : new Date(trade.entry_date).getTime();
    const exitMs = trade.exit_date
      ? (trade.exit_time
          ? new Date(`${trade.exit_date}T${trade.exit_time}`).getTime()
          : new Date(trade.exit_date).getTime())
      : null;
    return {
      id: trade.id,
      instrument: trade.instrument,
      direction: trade.position_type,
      entryPrice: Number(trade.entry_price),
      exitPrice: trade.exit_price != null ? Number(trade.exit_price) : null,
      stopLoss: trade.stop_loss != null ? Number(trade.stop_loss) : null,
      target: trade.target != null ? Number(trade.target) : null,
      positionSize: Number(trade.position_size),
      entryMs,
      exitMs,
    };
  }, [trade]);

  const addNote = async () => {
    if (!tradeId) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Sign in first"); return; }
    const { data, error } = await (supabase as any)
      .from("trade_annotations")
      .insert([{
        user_id: user.id,
        trade_id: tradeId,
        timestamp_ms: Date.now(),
        kind: newKind,
        note: newNote || null,
      }])
      .select()
      .single();
    if (error) { toast.error(error.message); return; }
    setNotes((n) => [...n, data]);
    setNewNote("");
    toast.success("Annotation pinned");
  };

  const removeNote = async (id: string) => {
    const { error } = await (supabase as any).from("trade_annotations").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setNotes((n) => n.filter((x) => x.id !== id));
  };

  if (!trade || !replayTrade) {
    return (
      <div className="min-h-screen bg-background">
        <NotionSidebar />
        <main style={{ marginLeft: isCollapsed ? 64 : 260 }} className="p-6">
          <p className="text-muted-foreground">Trade not found.</p>
          <Link to="/journal" className="text-primary underline text-sm">Back to journal</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: isCollapsed ? 64 : 260 }} className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to={`/journal/${trade.id}`}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" /> Trade
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-primary" />
                <h1 className="text-xl sm:text-2xl font-bold">Replay Studio</h1>
              </div>
              <p className="text-xs text-muted-foreground">
                TradingView-style playback with SL/TP overlays, multi-timeframe, running P&amp;L, and AI review.
              </p>
            </div>
          </div>
          <Link to={`/journal/${trade.id}`}>
            <Button variant="outline" size="sm">Open trade page <ExternalLink className="w-3.5 h-3.5 ml-1.5" /></Button>
          </Link>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-4">
          <div className="space-y-4">
            <ReplayEngine trade={replayTrade} />
            <TradeDoctorCard tradeId={trade.id} />
          </div>

          <Card className="p-4 space-y-3 h-fit">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-primary" />
              <h3 className="font-semibold">Replay Notes</h3>
            </div>
            <div className="space-y-2">
              <select
                value={newKind}
                onChange={(e) => setNewKind(e.target.value)}
                className="w-full h-9 px-2 rounded-md bg-background border border-border text-sm"
              >
                {MISTAKE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
              <Input
                placeholder="What did you see here?"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addNote()}
              />
              <Button size="sm" className="w-full" onClick={addNote}>
                Pin note
              </Button>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {notes.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">No notes yet — pin observations as you replay.</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="p-2 rounded-md bg-muted/40 border border-border group">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-primary">{n.kind}</p>
                        {n.note && <p className="text-xs text-foreground/80 mt-0.5 break-words">{n.note}</p>}
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {new Date(n.timestamp_ms).toLocaleString()}
                        </p>
                      </div>
                      <button
                        onClick={() => removeNote(n.id)}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

const TradeReplayStudio = () => (
  <SidebarStateProvider>
    <Inner />
  </SidebarStateProvider>
);

export default TradeReplayStudio;
