import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  createChart,
  CandlestickSeries,
  LineStyle,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Play, Pause, Square, RotateCcw, SkipBack, SkipForward,
  Rewind, FastForward, MapPin, Flag, Loader2, TrendingUp, TrendingDown,
} from "lucide-react";
import { TIMEFRAMES, REPLAY_SPEEDS, getTimeframe, type TimeframeId, type ReplaySpeed } from "@/lib/replay/timeframes";
import { fetchHistorical, type Candle } from "@/lib/replay/marketData";

export interface ReplayTrade {
  id: string;
  instrument: string;
  direction: "long" | "short" | null;
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  target: number | null;
  positionSize: number;
  entryMs: number;
  exitMs: number | null;
}

interface Props {
  trade: ReplayTrade;
}

export const ReplayEngine = ({ trade }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  const [tfId, setTfId] = useState<TimeframeId>("15m");
  const tf = useMemo(() => getTimeframe(tfId), [tfId]);

  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<"binance" | "twelvedata" | "synthetic" | "">("");
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);           // last revealed candle index
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<ReplaySpeed>(1);

  // ----- Load historical data -----
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchHistorical({
      instrument: trade.instrument,
      entryPrice: trade.entryPrice,
      entryMs: trade.entryMs,
      tf,
      bars: 400,
    }).then((res) => {
      if (cancelled) return;
      setCandles(res.candles);
      setSource(res.source);
      // Start at the candle just before entry
      const entrySec = Math.floor(trade.entryMs / 1000);
      const startIdx = Math.max(20, res.candles.findIndex((c) => c.time >= entrySec) - 5);
      setIndex(startIdx > 0 ? startIdx : Math.floor(res.candles.length / 3));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [trade.instrument, trade.entryMs, trade.entryPrice, tf]);

  // ----- Init chart -----
  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: "transparent" },
        textColor: "hsl(var(--foreground))",
        fontFamily: "inherit",
      },
      grid: {
        vertLines: { color: "hsla(0,0%,50%,0.08)" },
        horzLines: { color: "hsla(0,0%,50%,0.08)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "hsla(0,0%,50%,0.2)" },
      timeScale: { borderColor: "hsla(0,0%,50%,0.2)", timeVisible: true, secondsVisible: false },
      autoSize: true,
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#10b981", downColor: "#ef4444",
      wickUpColor: "#10b981", wickDownColor: "#ef4444",
      borderVisible: false,
    });
    chartRef.current = chart;
    seriesRef.current = series;
    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  // ----- Update visible candles + price lines when index changes -----
  useEffect(() => {
    const s = seriesRef.current;
    if (!s || candles.length === 0) return;

    const visible = candles.slice(0, Math.max(1, index + 1)).map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open, high: c.high, low: c.low, close: c.close,
    }));
    s.setData(visible);

    // Clear existing price lines before recreating them
    const existing = (s as unknown as { priceLines?: () => unknown[] }).priceLines?.() || [];
    for (const pl of existing) {
      try { s.removePriceLine(pl as never); } catch { /* ignore */ }
    }


    const entryLine = s.createPriceLine({
      price: trade.entryPrice,
      color: trade.direction === "short" ? "#ef4444" : "#3b82f6",
      lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: "Entry",
    });
    void entryLine;

    if (trade.stopLoss != null) {
      s.createPriceLine({
        price: trade.stopLoss, color: "#ef4444", lineWidth: 1,
        lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "SL",
      });
    }
    if (trade.target != null) {
      s.createPriceLine({
        price: trade.target, color: "#10b981", lineWidth: 1,
        lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "TP",
      });
    }
    if (trade.exitPrice != null) {
      s.createPriceLine({
        price: trade.exitPrice, color: "#a855f7", lineWidth: 1,
        lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "Exit",
      });
    }
  }, [candles, index, trade]);

  // ----- Playback loop -----
  useEffect(() => {
    if (!playing) return;
    const stepMs = Math.max(30, 1000 / speed);
    const id = window.setInterval(() => {
      setIndex((i) => {
        if (i >= candles.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [playing, speed, candles.length]);

  // ----- Controls -----
  const jump = useCallback((to: "entry" | "exit" | "start" | "end") => {
    if (candles.length === 0) return;
    if (to === "start") return setIndex(20);
    if (to === "end") return setIndex(candles.length - 1);
    const ms = to === "entry" ? trade.entryMs : (trade.exitMs ?? trade.entryMs);
    const sec = Math.floor(ms / 1000);
    const idx = candles.findIndex((c) => c.time >= sec);
    setIndex(idx > 0 ? idx : candles.length - 1);
  }, [candles, trade.entryMs, trade.exitMs]);

  // ----- Running P&L -----
  const runningPnl = useMemo(() => {
    if (candles.length === 0 || index < 0) return 0;
    const last = candles[Math.min(index, candles.length - 1)];
    if (!last) return 0;
    const entrySec = Math.floor(trade.entryMs / 1000);
    if (last.time < entrySec) return 0;
    const dir = trade.direction === "short" ? -1 : 1;
    return (last.close - trade.entryPrice) * dir * trade.positionSize;
  }, [candles, index, trade]);

  const currentPrice = candles[Math.min(index, candles.length - 1)]?.close ?? trade.entryPrice;
  const progress = candles.length > 0 ? Math.round((index / (candles.length - 1)) * 100) : 0;

  return (
    <Card className="p-4 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{trade.instrument} · Replay</h3>
          <p className="text-[11px] text-muted-foreground">
            {source === "binance" ? "Live Binance historical data" : source === "twelvedata" ? "Live Twelve Data historical" : source === "synthetic" ? "Synthetic data around trade entry" : ""}
            {" · "}{candles.length} candles · frame {index + 1}/{candles.length}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] uppercase text-muted-foreground">Price</p>
            <p className="font-mono font-semibold">{currentPrice.toFixed(4)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase text-muted-foreground">Running P&L</p>
            <p className={`font-mono font-bold flex items-center justify-end gap-1 ${runningPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {runningPnl >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {runningPnl >= 0 ? "+" : ""}${runningPnl.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="relative rounded-lg overflow-hidden border border-border bg-background/50" style={{ height: 460 }}>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 z-10">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}
        <div ref={containerRef} className="absolute inset-0" />
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          <Button size="icon" variant="outline" onClick={() => jump("start")} title="Restart">
            <RotateCcw className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="outline" onClick={() => setIndex((i) => Math.max(0, i - 1))} title="Previous candle">
            <SkipBack className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant={playing ? "secondary" : "default"}
            onClick={() => setPlaying((p) => !p)}
            disabled={loading}
            title={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
          <Button size="icon" variant="outline" onClick={() => setPlaying(false)} title="Stop">
            <Square className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="outline" onClick={() => setIndex((i) => Math.min(candles.length - 1, i + 1))} title="Next candle">
            <SkipForward className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex gap-1 ml-2">
          <Button size="sm" variant="outline" onClick={() => jump("entry")}>
            <MapPin className="w-3.5 h-3.5 mr-1.5" /> Entry
          </Button>
          <Button size="sm" variant="outline" onClick={() => jump("exit")}>
            <Flag className="w-3.5 h-3.5 mr-1.5" /> Exit
          </Button>
          <Button size="sm" variant="outline" onClick={() => jump("end")}>
            <FastForward className="w-3.5 h-3.5 mr-1.5" /> End
          </Button>
        </div>

        <div className="flex items-center gap-1 ml-auto">
          <Rewind className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-[10px] uppercase text-muted-foreground mr-1">Speed</span>
          {REPLAY_SPEEDS.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={speed === s ? "default" : "outline"}
              className="h-7 px-2 text-[11px]"
              onClick={() => setSpeed(s)}
            >
              {s}x
            </Button>
          ))}
        </div>
      </div>

      {/* Timeframes */}
      <div className="flex flex-wrap gap-1 pt-1 border-t border-border">
        <span className="text-[10px] uppercase text-muted-foreground self-center mr-1">Timeframe</span>
        {TIMEFRAMES.map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tfId === t.id ? "default" : "ghost"}
            className="h-7 px-2 text-[11px]"
            onClick={() => setTfId(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>
    </Card>
  );
};
