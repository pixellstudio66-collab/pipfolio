import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Trophy, Plus, Trash2 } from "lucide-react";
import { usePropFirmChallenges, PropFirmInput } from "@/hooks/usePropFirmChallenges";
import { motion } from "framer-motion";

const Gauge = ({ pct, label, danger }: { pct: number; label: string; danger?: boolean }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const color = danger ? (pct > 80 ? "#FF4D6D" : pct > 50 ? "#FFA500" : "#00FF99") : (pct >= 100 ? "#00FF99" : pct >= 50 ? "#A855F7" : "#6D28FF");
  return (
    <div>
      <div className="flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
        <span>{label}</span><span className="kpi-num" style={{ color }}>{pct.toFixed(1)}%</span>
      </div>
      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${color}, ${color}aa)`, boxShadow: `0 0 12px ${color}88` }}
        />
      </div>
    </div>
  );
};

export const PropFirmTracker = () => {
  const { challenges, create, remove } = usePropFirmChallenges();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PropFirmInput>({
    name: "", firm: "", account_size: 100000, phase: "phase_1",
    profit_target_pct: 8, max_daily_dd_pct: 5, max_total_dd_pct: 10,
    current_balance: 100000, start_date: null, end_date: null, status: "active", notes: null,
  });

  const submit = async () => {
    await create.mutateAsync(form);
    setOpen(false);
    setForm({ ...form, name: "", firm: "" });
  };

  return (
    <Card className="p-5 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#C4B5FD]" />
          <h3 className="text-lg font-bold obsidian-gradient-text">Prop Firm Tracker</h3>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white">
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Challenge</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Firm</Label><Input value={form.firm || ""} onChange={e => setForm({ ...form, firm: e.target.value })} placeholder="FTMO, Apex..." /></div>
              <div><Label>Account Size</Label><Input type="number" value={form.account_size} onChange={e => setForm({ ...form, account_size: +e.target.value, current_balance: +e.target.value })} /></div>
              <div><Label>Phase</Label><Input value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value })} /></div>
              <div><Label>Profit Target %</Label><Input type="number" value={form.profit_target_pct} onChange={e => setForm({ ...form, profit_target_pct: +e.target.value })} /></div>
              <div><Label>Current Balance</Label><Input type="number" value={form.current_balance} onChange={e => setForm({ ...form, current_balance: +e.target.value })} /></div>
              <div><Label>Max Daily DD %</Label><Input type="number" value={form.max_daily_dd_pct} onChange={e => setForm({ ...form, max_daily_dd_pct: +e.target.value })} /></div>
              <div><Label>Max Total DD %</Label><Input type="number" value={form.max_total_dd_pct} onChange={e => setForm({ ...form, max_total_dd_pct: +e.target.value })} /></div>
            </div>
            <Button onClick={submit} className="mt-3 bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white">Create</Button>
          </DialogContent>
        </Dialog>
      </div>

      {challenges.length === 0 ? (
        <div className="text-sm text-muted-foreground py-10 text-center">
          No active challenges — add a prop firm account to track profit targets and drawdown live.
        </div>
      ) : (
        <div className="space-y-3">
          {challenges.map(c => {
            const pnl = c.current_balance - c.account_size;
            const progressPct = c.account_size > 0 ? (pnl / (c.account_size * c.profit_target_pct / 100)) * 100 : 0;
            const totalDDPct = c.account_size > 0 ? Math.max(0, ((c.account_size - c.current_balance) / c.account_size) * 100) : 0;
            const ddUsedPct = c.max_total_dd_pct > 0 ? (totalDDPct / c.max_total_dd_pct) * 100 : 0;
            return (
              <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-lg bg-black/30 border border-white/5">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="font-bold text-white">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.firm} · ${c.account_size.toLocaleString()} · {c.phase}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`kpi-num font-bold ${pnl >= 0 ? "text-[#00FF99]" : "text-[#FF4D6D]"}`}>
                      {pnl >= 0 ? "+" : ""}${pnl.toFixed(0)}
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => remove.mutate(c.id)}>
                      <Trash2 className="w-4 h-4 text-[#FF4D6D]" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Gauge pct={progressPct} label={`Profit Target (${c.profit_target_pct}%)`} />
                  <Gauge pct={ddUsedPct} label={`Drawdown Used (${c.max_total_dd_pct}%)`} danger />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
