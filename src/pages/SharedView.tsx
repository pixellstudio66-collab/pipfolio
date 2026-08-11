import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Lock, ShieldCheck, TriangleAlert } from "lucide-react";
import type { ShareSettings } from "@/hooks/useShareLinks";

type SharedTrade = {
  id: string;
  entry_date: string;
  exit_date: string | null;
  instrument: string;
  position_type: string | null;
  result: "win" | "loss" | "flat" | null;
  entry_price?: number | null;
  exit_price?: number | null;
  position_size?: number | null;
  fees?: number | null;
  strategy_tag?: string | null;
  notes?: string | null;
};

type Payload = {
  share: { resource_type: string; title: string | null; settings: ShareSettings; created_at: string };
  trades: SharedTrade[];
  startingBalance: number | null;
};

const pnlOf = (t: SharedTrade) => {
  if (t.entry_price == null || t.exit_price == null || t.position_size == null) return null;
  const dir = t.position_type === "short" ? -1 : 1;
  return (t.exit_price - t.entry_price) * dir * t.position_size - (t.fees || 0);
};

const fmt = (n: number) => `${n >= 0 ? "+" : "-"}$${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export default function SharedView() {
  const { token = "" } = useParams();
  const [data, setData] = useState<Payload | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "password" | "error">("loading");
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");

  const load = async (pw?: string) => {
    setState("loading");
    try {
      const base = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/shared-view`;
      const url = `${base}?token=${encodeURIComponent(token)}${pw ? `&password=${encodeURIComponent(pw)}` : ""}`;
      const res = await fetch(url);
      const body = await res.json();
      if (res.ok) { setData(body); setState("ok"); return; }
      if (body.error === "password_required" || body.error === "bad_password") {
        setMessage(body.error === "bad_password" ? "That password didn't match." : "");
        setState("password");
        return;
      }
      setMessage(
        body.error === "expired" ? "This link has expired."
          : body.error === "not_found" ? "This link doesn't exist or has been revoked."
          : "We couldn't load this shared view.",
      );
      setState("error");
    } catch {
      setMessage("Network error — please retry.");
      setState("error");
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [token]);

  const s = data?.share.settings ?? {};
  const showPnl = s.showPnl !== false;

  const { curve, stats, byDay } = useMemo(() => {
    const trades = (data?.trades ?? []).filter(t => t.result !== null);
    let equity = data?.startingBalance ?? 0;
    let peak = equity;
    const curve: { date: string; equity: number; pnl: number; dd: number }[] = [];
    const dayMap = new Map<string, { pnl: number; count: number; wins: number }>();
    let wins = 0, net = 0, best = 0, worst = 0, maxDD = 0;

    for (const t of trades) {
      const p = pnlOf(t) ?? 0;
      net += p; equity += p; peak = Math.max(peak, equity);
      maxDD = Math.max(maxDD, peak - equity);
      best = Math.max(best, p); worst = Math.min(worst, p);
      if (t.result === "win") wins++;
      const key = (t.exit_date || t.entry_date).slice(0, 10);
      const d = dayMap.get(key) ?? { pnl: 0, count: 0, wins: 0 };
      d.pnl += p; d.count++; if (t.result === "win") d.wins++;
      dayMap.set(key, d);
      curve.push({ date: key, equity, pnl: p, dd: peak - equity });
    }
    return {
      curve,
      byDay: [...dayMap.entries()].sort((a, b) => a[0].localeCompare(b[0])),
      stats: {
        total: trades.length,
        winRate: trades.length ? (wins / trades.length) * 100 : 0,
        net, best, worst, maxDD,
      },
    };
  }, [data]);

  if (state === "loading") {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-5xl mx-auto space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (state === "password") {
    return (
      <div className="min-h-screen bg-background grid place-items-center p-6">
        <Card className="p-6 w-full max-w-sm space-y-4 text-center">
          <Lock className="w-6 h-6 mx-auto text-primary" />
          <div>
            <h1 className="font-semibold">Password protected</h1>
            <p className="text-sm text-muted-foreground">Enter the password to view this share.</p>
          </div>
          <Input type="password" value={password} onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && load(password)} placeholder="Password" />
          {message && <p className="text-xs text-destructive">{message}</p>}
          <Button className="w-full" onClick={() => load(password)}>Unlock</Button>
        </Card>
      </div>
    );
  }

  if (state === "error" || !data) {
    return (
      <div className="min-h-screen bg-background grid place-items-center p-6">
        <Card className="p-8 max-w-sm text-center space-y-3">
          <TriangleAlert className="w-6 h-6 mx-auto text-amber-400" />
          <h1 className="font-semibold">Link unavailable</h1>
          <p className="text-sm text-muted-foreground">{message}</p>
          <Button variant="outline" asChild><Link to="/">Go to Pipfolio</Link></Button>
        </Card>
      </div>
    );
  }

  const kind = data.share.resource_type;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Shared {kind}</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {data.share.title || (s.anonymous ? "Anonymous trader" : "Trading performance")}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Read-only shared view
          </div>
        </motion.header>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {s.showTradeCount !== false && (
            <Card className="p-4"><p className="text-xs text-muted-foreground">Trades</p>
              <p className="text-2xl font-semibold tabular-nums">{stats.total}</p></Card>
          )}
          <Card className="p-4"><p className="text-xs text-muted-foreground">Win rate</p>
            <p className="text-2xl font-semibold tabular-nums">{stats.winRate.toFixed(1)}%</p></Card>
          {showPnl && (
            <Card className="p-4"><p className="text-xs text-muted-foreground">Net P&L</p>
              <p className={`text-2xl font-semibold tabular-nums ${stats.net >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {s.percentOnly && data.startingBalance
                  ? `${((stats.net / data.startingBalance) * 100).toFixed(2)}%`
                  : fmt(stats.net)}
              </p></Card>
          )}
          {showPnl && s.showDrawdown && (
            <Card className="p-4"><p className="text-xs text-muted-foreground">Max drawdown</p>
              <p className="text-2xl font-semibold tabular-nums text-red-400">{fmt(-stats.maxDD)}</p></Card>
          )}
        </div>

        {showPnl && (kind === "equity" || kind === "dashboard" || kind === "analytics") && curve.length > 1 && (
          <Card className="p-4">
            <h2 className="text-sm font-semibold mb-3">Equity curve</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={curve}>
                  <defs>
                    <linearGradient id="sharedEq" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis dataKey="date" hide={!s.showDates} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" width={70} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }}
                    formatter={(v: number) => [fmt(v), "Equity"]}
                  />
                  <Area type="monotone" dataKey="equity" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#sharedEq)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        {kind === "calendar" && (
          <Card className="p-4">
            <h2 className="text-sm font-semibold mb-3">Trading days</h2>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {byDay.map(([day, d]) => (
                <div key={day}
                  className={`rounded-xl border p-2.5 text-center ${
                    d.pnl > 0 ? "border-emerald-500/25 bg-emerald-500/10"
                    : d.pnl < 0 ? "border-red-500/25 bg-red-500/10"
                    : "border-border/60"}`}>
                  <p className="text-[10px] text-muted-foreground">{s.showDates ? day.slice(5) : "•"}</p>
                  {showPnl && (
                    <p className={`text-xs font-semibold tabular-nums ${d.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {fmt(d.pnl)}
                    </p>
                  )}
                  {s.showTradeCount !== false && <p className="text-[10px] text-muted-foreground">{d.count} trades</p>}
                </div>
              ))}
            </div>
          </Card>
        )}

        {kind === "trade" && data.trades.map(t => (
          <Card key={t.id} className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">{t.instrument}</h2>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">{t.position_type ?? "—"}</p>
              </div>
              {showPnl && pnlOf(t) !== null && (
                <p className={`text-2xl font-semibold tabular-nums ${(pnlOf(t) as number) >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {fmt(pnlOf(t) as number)}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              {showPnl && <div><p className="text-xs text-muted-foreground">Entry</p><p className="tabular-nums">{t.entry_price ?? "—"}</p></div>}
              {showPnl && <div><p className="text-xs text-muted-foreground">Exit</p><p className="tabular-nums">{t.exit_price ?? "—"}</p></div>}
              {s.showDates && <div><p className="text-xs text-muted-foreground">Date</p><p>{t.entry_date}</p></div>}
              {s.showStrategies && <div><p className="text-xs text-muted-foreground">Strategy</p><p>{t.strategy_tag ?? "—"}</p></div>}
            </div>
            {s.showNotes && t.notes && <p className="text-sm text-muted-foreground whitespace-pre-wrap border-t border-border/50 pt-3">{t.notes}</p>}
          </Card>
        ))}

        {stats.total === 0 && (
          <Card className="p-10 text-center text-sm text-muted-foreground">Nothing has been shared here yet.</Card>
        )}

        <footer className="pt-4 text-center text-xs text-muted-foreground">
          Shared with <Link to="/" className="text-primary hover:underline">Pipfolio</Link>
        </footer>
      </div>
    </div>
  );
}
