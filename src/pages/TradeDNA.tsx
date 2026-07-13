import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Dna, TrendingUp, TrendingDown, Trophy, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTrades, Trade } from "@/hooks/useTrades";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

type Bucket = { key: string; wins: number; losses: number; pnl: number; count: number };

const groupBy = (trades: Trade[], keyFn: (t: Trade) => string | null | undefined) => {
  const map = new Map<string, Bucket>();
  for (const t of trades) {
    const k = keyFn(t);
    if (!k) continue;
    const m = calculateTradeMetrics(t);
    const b = map.get(k) || { key: k, wins: 0, losses: 0, pnl: 0, count: 0 };
    b.count++;
    b.pnl += m.pnlNet;
    if (m.isWin) b.wins++; else b.losses++;
    map.set(k, b);
  }
  return Array.from(map.values());
};

const scoreOf = (b: Bucket) => {
  if (b.count < 2) return -Infinity; // ignore n=1
  const wr = b.wins / b.count;
  // combines win rate + normalized P&L, penalizes small samples
  return wr * 100 + b.pnl / 10 + Math.min(b.count, 20);
};

const DNASection = ({
  title,
  buckets,
  minSample = 2,
}: {
  title: string;
  buckets: Bucket[];
  minSample?: number;
}) => {
  const eligible = buckets.filter((b) => b.count >= minSample);
  const sorted = [...eligible].sort((a, b) => scoreOf(b) - scoreOf(a));
  const best = sorted.slice(0, 3);
  const worst = [...eligible].sort((a, b) => scoreOf(a) - scoreOf(b)).slice(0, 3);

  return (
    <Card className="p-5">
      <h3 className="font-bold text-base mb-4">{title}</h3>
      {eligible.length === 0 ? (
        <p className="text-xs text-muted-foreground">Not enough data yet — need at least {minSample} trades per group.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 text-emerald-400">
              <Trophy className="w-4 h-4" />
              <p className="text-xs font-semibold uppercase tracking-wide">Strongest</p>
            </div>
            <ul className="space-y-2">
              {best.map((b) => (
                <li key={b.key} className="flex items-center justify-between text-sm">
                  <span className="truncate max-w-[60%] font-medium">{b.key}</span>
                  <span className="text-xs text-muted-foreground">
                    {((b.wins / b.count) * 100).toFixed(0)}% WR · {b.count}T ·{" "}
                    <span className={b.pnl >= 0 ? "text-emerald-400" : "text-red-400"}>
                      {b.pnl >= 0 ? "+" : ""}${b.pnl.toFixed(0)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2 text-red-400">
              <AlertTriangle className="w-4 h-4" />
              <p className="text-xs font-semibold uppercase tracking-wide">Weakest</p>
            </div>
            <ul className="space-y-2">
              {worst.map((b) => (
                <li key={b.key} className="flex items-center justify-between text-sm">
                  <span className="truncate max-w-[60%] font-medium">{b.key}</span>
                  <span className="text-xs text-muted-foreground">
                    {((b.wins / b.count) * 100).toFixed(0)}% WR · {b.count}T ·{" "}
                    <span className={b.pnl >= 0 ? "text-emerald-400" : "text-red-400"}>
                      {b.pnl >= 0 ? "+" : ""}${b.pnl.toFixed(0)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
};

const dayName = (d: Date) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];

const TradeDNA = () => {
  const { trades, isLoading } = useTrades();

  const closed = useMemo(() => trades.filter((t) => t.exit_price != null), [trades]);

  const sections = useMemo(() => {
    if (closed.length === 0) return null;
    return {
      instrument: groupBy(closed, (t) => t.instrument),
      session: groupBy(closed, (t) => t.session_tag),
      strategy: groupBy(closed, (t) => t.strategy_tag),
      emotion: groupBy(closed, (t) => t.emotion_tag),
      dayOfWeek: groupBy(closed, (t) => dayName(new Date(t.entry_date))),
      direction: groupBy(closed, (t) => t.position_type),
    };
  }, [closed]);

  const overall = useMemo(() => {
    if (closed.length === 0) return null;
    const m = closed.map(calculateTradeMetrics);
    const wins = m.filter((x) => x.isWin).length;
    const pnl = m.reduce((s, x) => s + x.pnlNet, 0);
    return { wins, count: closed.length, pnl, wr: (wins / closed.length) * 100 };
  }, [closed]);

  return (
    <div className="min-h-screen px-4 sm:px-6 py-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to="/dashboard">
            <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4 mr-2" /> Dashboard</Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Dna className="w-6 h-6 text-primary" />
              <h1 className="text-2xl sm:text-3xl font-bold">Trade DNA™</h1>
            </div>
            <p className="text-xs text-muted-foreground">The unique fingerprint of how you trade — best & worst edges.</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading your DNA…</div>
      ) : !overall ? (
        <Card className="p-12 text-center">
          <Dna className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-muted-foreground mb-4">Journal some closed trades to unlock your Trade DNA.</p>
          <Link to="/journal/new"><Button>Journal a trade</Button></Link>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <Card className="p-4">
              <p className="text-xs text-muted-foreground">Trades analyzed</p>
              <p className="text-2xl font-bold">{overall.count}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-muted-foreground">Win rate</p>
              <p className="text-2xl font-bold">{overall.wr.toFixed(1)}%</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-muted-foreground">Net P&amp;L</p>
              <p className={`text-2xl font-bold ${overall.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {overall.pnl >= 0 ? "+" : ""}${overall.pnl.toFixed(0)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-muted-foreground">Wins / Losses</p>
              <p className="text-2xl font-bold">
                <TrendingUp className="w-4 h-4 inline text-emerald-400" /> {overall.wins}{" "}
                <TrendingDown className="w-4 h-4 inline text-red-400 ml-2" /> {overall.count - overall.wins}
              </p>
            </Card>
          </div>

          <div className="grid gap-4">
            <DNASection title="By Instrument" buckets={sections!.instrument} />
            <DNASection title="By Session" buckets={sections!.session} />
            <DNASection title="By Strategy / Setup" buckets={sections!.strategy} />
            <DNASection title="By Emotion" buckets={sections!.emotion} />
            <DNASection title="By Day of Week" buckets={sections!.dayOfWeek} />
            <DNASection title="By Direction" buckets={sections!.direction} />
          </div>
        </>
      )}
    </div>
  );
};

export default TradeDNA;
