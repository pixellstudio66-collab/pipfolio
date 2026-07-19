import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  createChart,
  CandlestickSeries,
  LineStyle,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
  type IPriceLine,
} from "lightweight-charts";
import html2canvas from "html2canvas";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Camera, Loader2, MousePointerClick, Keyboard, TrendingUp, TrendingDown,
  Target, ShieldAlert, Crosshair, RefreshCw, Sparkles,
} from "lucide-react";
import { TIMEFRAMES, getTimeframe, type TimeframeId } from "@/lib/replay/timeframes";
import { fetchHistorical, type Candle } from "@/lib/replay/marketData";
import { calculatePnL } from "@/utils/pnlCalculator";
import { useTrades } from "@/hooks/useTrades";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type PlaceMode = "type" | "draw";
type Field = "entry" | "sl" | "tp";

const FIELD_ORDER: Field[] = ["entry", "sl", "tp"];
const FIELD_META: Record<Field, { label: string; color: string; icon: React.ElementType }> = {
  entry: { label: "Entry", color: "#3b82f6", icon: Crosshair },
  sl:    { label: "Stop",  color: "#ef4444", icon: ShieldAlert },
  tp:    { label: "Target",color: "#10b981", icon: Target },
};

interface Props {
  onSaved?: () => void;
}

export const VisualTradeEntry = ({ onSaved }: Props) => {
  const { createTrade } = useTrades();
  const { settings: riskSettings } = useRiskSettings();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const linesRef = useRef<Partial<Record<Field, IPriceLine>>>({});

  const [symbol, setSymbol] = useState("BTCUSDT");
  const [tfId, setTfId] = useState<TimeframeId>("15m");
  const tf = useMemo(() => getTimeframe(tfId), [tfId]);
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [mode, setMode] = useState<PlaceMode>("type");
  const [activeField, setActiveField] = useState<Field>("entry");

  const [entry, setEntry] = useState<string>("");
  const [sl, setSl] = useState<string>("");
  const [tp, setTp] = useState<string>("");
  const [size, setSize] = useState<string>("0.10");
  const [fees, setFees] = useState<string>("0");

  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<"binance" | "twelvedata" | "synthetic" | "">("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ---- Load candles ----
  const loadCandles = useCallback(async () => {
    if (!symbol) return;
    setLoading(true);
    const res = await fetchHistorical({
      instrument: symbol,
      entryPrice: parseFloat(entry) || 0,
      entryMs: Date.now(),
      tf,
      bars: 220,
    });
    setCandles(res.candles);
    setSource(res.source);
    setLoading(false);
    // Prefill entry with the latest close if empty
    if (!entry && res.candles.length) {
      setEntry(res.candles[res.candles.length - 1].close.toFixed(res.candles[0].close < 5 ? 4 : 2));
    }
  }, [symbol, tf]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadCandles(); }, [loadCandles]);

  // ---- Init chart ----
  useEffect(() => {
    if (!wrapperRef.current) return;
    const chart = createChart(wrapperRef.current, {
      layout: {
        background: { color: "transparent" },
        textColor: "hsl(var(--foreground))",
        fontFamily: "inherit",
      },
      grid: {
        vertLines: { color: "hsla(0,0%,50%,0.06)" },
        horzLines: { color: "hsla(0,0%,50%,0.06)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "hsla(0,0%,50%,0.15)" },
      timeScale: { borderColor: "hsla(0,0%,50%,0.15)", timeVisible: true, secondsVisible: false },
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
      linesRef.current = {};
    };
  }, []);

  // ---- Push candles into series ----
  useEffect(() => {
    const s = seriesRef.current;
    if (!s || candles.length === 0) return;
    s.setData(candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open, high: c.high, low: c.low, close: c.close,
    })));
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  // ---- Sync price lines with state ----
  useEffect(() => {
    const s = seriesRef.current;
    if (!s) return;
    const values: Record<Field, number | null> = {
      entry: parseFloat(entry) || null,
      sl:    parseFloat(sl)    || null,
      tp:    parseFloat(tp)    || null,
    };
    (Object.keys(values) as Field[]).forEach((f) => {
      const existing = linesRef.current[f];
      if (existing) { try { s.removePriceLine(existing); } catch {} linesRef.current[f] = undefined; }
      const v = values[f];
      if (v != null && !Number.isNaN(v)) {
        linesRef.current[f] = s.createPriceLine({
          price: v,
          color: FIELD_META[f].color,
          lineWidth: f === "entry" ? 2 : 1,
          lineStyle: f === "entry" ? LineStyle.Solid : LineStyle.Dashed,
          axisLabelVisible: true,
          title: FIELD_META[f].label,
        });
      }
    });
  }, [entry, sl, tp, candles]);

  // ---- Click-to-place in draw mode ----
  useEffect(() => {
    const chart = chartRef.current;
    const s = seriesRef.current;
    if (!chart || !s) return;
    const handler = (param: any) => {
      if (mode !== "draw") return;
      if (!param.point) return;
      const price = s.coordinateToPrice(param.point.y);
      if (price == null) return;
      const decimals = candles[0] && candles[0].close < 5 ? 4 : 2;
      const rounded = Number(price).toFixed(decimals);
      const setters = { entry: setEntry, sl: setSl, tp: setTp } as const;
      setters[activeField](rounded);
      // advance to next field in cycle
      const idx = FIELD_ORDER.indexOf(activeField);
      setActiveField(FIELD_ORDER[(idx + 1) % FIELD_ORDER.length]);
    };
    chart.subscribeClick(handler);
    return () => { try { chart.unsubscribeClick(handler); } catch {} };
  }, [mode, activeField, candles]);

  // ---- Live P&L preview ----
  const preview = useMemo(() => {
    const e = parseFloat(entry), sVal = parseFloat(sl), t = parseFloat(tp), lots = parseFloat(size);
    if (!symbol || !e || !lots) return null;
    const atSL = sVal ? calculatePnL({
      instrument: symbol, direction, entryPrice: e, exitPrice: sVal,
      stopLoss: sVal || null, target: t || null, lots,
      fees: parseFloat(fees) || 0, leverage: riskSettings?.leverage ?? null,
    }) : null;
    const atTP = t ? calculatePnL({
      instrument: symbol, direction, entryPrice: e, exitPrice: t,
      stopLoss: sVal || null, target: t || null, lots,
      fees: parseFloat(fees) || 0, leverage: riskSettings?.leverage ?? null,
    }) : null;
    const planned = calculatePnL({
      instrument: symbol, direction, entryPrice: e, exitPrice: null,
      stopLoss: sVal || null, target: t || null, lots,
      fees: parseFloat(fees) || 0, leverage: riskSettings?.leverage ?? null,
    });
    return { atSL, atTP, planned };
  }, [symbol, direction, entry, sl, tp, size, fees, riskSettings?.leverage]);


  // ---- Capture & Save ----
  const captureAndSave = async () => {
    if (!symbol || !entry || !size) {
      toast.error("Symbol, entry price and size are required");
      return;
    }
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let screenshotPath: string | null = null;
      if (wrapperRef.current) {
        try {
          const canvas = await html2canvas(wrapperRef.current, {
            backgroundColor: "#09090b",
            scale: 2,
            logging: false,
            useCORS: true,
          });
          const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/png", 0.92));
          if (blob) {
            const path = `${user.id}/${Date.now()}_${symbol}_${tfId}.png`;
            const { error } = await supabase.storage.from("trade-screenshots").upload(path, blob, {
              contentType: "image/png", upsert: false,
            });
            if (!error) screenshotPath = path;
          }
        } catch (e) {
          console.warn("Chart capture failed, saving trade without screenshot", e);
        }
      }

      createTrade.mutate({
        instrument: symbol.toUpperCase(),
        position_type: direction,
        entry_date: new Date().toISOString().split("T")[0],
        entry_time: new Date().toTimeString().slice(0, 5),
        entry_price: parseFloat(entry),
        stop_loss: parseFloat(sl) || null,
        target: parseFloat(tp) || null,
        exit_price: null,
        position_size: parseFloat(size),
        fees: parseFloat(fees) || 0,
        screenshot_before: screenshotPath,
        notes: `Visual entry · ${tfId} · ${source || "chart"}`,
      }, {
        onSuccess: () => {
          toast.success(screenshotPath ? "Trade saved with chart snapshot" : "Trade saved");
          setSl(""); setTp(""); setSize("0.10"); setFees("0");
          onSaved?.();
        },
        onError: (e: any) => toast.error(e?.message || "Failed to save trade"),
        onSettled: () => setSaving(false),
      });
    } catch (e: any) {
      toast.error(e?.message || "Failed to save trade");
      setSaving(false);
    }
  };

  const ActiveIcon = FIELD_META[activeField].icon;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
      {/* Chart column */}
      <Card className="p-3 bg-card/60 backdrop-blur border-border/50">
        {/* Chart toolbar */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Input
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              className="h-9 w-32 font-mono font-bold"
              placeholder="BTCUSDT"
            />
            <Select value={tfId} onValueChange={(v) => setTfId(v as TimeframeId)}>
              <SelectTrigger className="h-9 w-20"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIMEFRAMES.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={loadCandles} title="Refresh">
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </Button>
          </div>

          <div className="flex items-center gap-1 ml-auto">
            <ToggleGroup type="single" value={direction} onValueChange={(v) => v && setDirection(v as any)} className="border border-border/50 rounded-md">
              <ToggleGroupItem value="long" className="h-9 px-3 data-[state=on]:bg-emerald-500/20 data-[state=on]:text-emerald-300 gap-1">
                <TrendingUp className="w-4 h-4" /> Long
              </ToggleGroupItem>
              <ToggleGroupItem value="short" className="h-9 px-3 data-[state=on]:bg-red-500/20 data-[state=on]:text-red-300 gap-1">
                <TrendingDown className="w-4 h-4" /> Short
              </ToggleGroupItem>
            </ToggleGroup>

            <ToggleGroup type="single" value={mode} onValueChange={(v) => v && setMode(v as PlaceMode)} className="border border-border/50 rounded-md">
              <ToggleGroupItem value="type" className="h-9 px-3 data-[state=on]:bg-primary/20 data-[state=on]:text-primary gap-1" title="Type prices">
                <Keyboard className="w-4 h-4" /> <span className="hidden sm:inline">Type</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="draw" className="h-9 px-3 data-[state=on]:bg-primary/20 data-[state=on]:text-primary gap-1" title="Click on chart to place levels">
                <MousePointerClick className="w-4 h-4" /> <span className="hidden sm:inline">Draw</span>
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>

        {/* Chart */}
        <div className="relative">
          <div
            ref={wrapperRef}
            className={cn(
              "w-full rounded-lg border border-border/40 bg-background/40 h-[440px] md:h-[520px]",
              mode === "draw" && "cursor-crosshair"
            )}
          />
          {loading && (
            <div className="absolute inset-0 grid place-items-center bg-background/60 backdrop-blur-sm rounded-lg">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          )}
          {mode === "draw" && !loading && (
            <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full border border-border/60 bg-background/80 backdrop-blur px-3 py-1.5 text-xs font-medium shadow-lg">
              <ActiveIcon className="w-3.5 h-3.5" style={{ color: FIELD_META[activeField].color }} />
              <span>Click to place</span>
              <span className="font-semibold" style={{ color: FIELD_META[activeField].color }}>
                {FIELD_META[activeField].label}
              </span>
            </div>
          )}
          {source && !loading && (
            <div className="absolute bottom-3 right-3 text-[10px] uppercase tracking-wider text-muted-foreground bg-background/60 backdrop-blur px-2 py-0.5 rounded">
              {source === "binance" ? "Live · Binance" : source === "twelvedata" ? "Live · Twelve Data" : "Simulated"}
            </div>
          )}
        </div>

        {/* Legend chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          {FIELD_ORDER.map((f) => {
            const v = f === "entry" ? entry : f === "sl" ? sl : tp;
            const Icon = FIELD_META[f].icon;
            return (
              <button
                key={f}
                type="button"
                onClick={() => { setMode("draw"); setActiveField(f); }}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all",
                  activeField === f && mode === "draw"
                    ? "border-current shadow-sm scale-[1.02]"
                    : "border-border/50 hover:border-border"
                )}
                style={{ color: FIELD_META[f].color }}
              >
                <Icon className="w-3 h-3" />
                {FIELD_META[f].label}
                <span className="text-muted-foreground font-mono">{v || "—"}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Side panel */}
      <Card className="p-4 bg-card/60 backdrop-blur border-border/50 space-y-4 h-fit">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="font-semibold">Trade Details</h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {FIELD_ORDER.map((f) => {
            const value = f === "entry" ? entry : f === "sl" ? sl : tp;
            const setter = f === "entry" ? setEntry : f === "sl" ? setSl : setTp;
            return (
              <div key={f}>
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: FIELD_META[f].color }} />
                  {FIELD_META[f].label}
                </Label>
                <Input
                  type="number" step="0.0001"
                  value={value}
                  onFocus={() => setActiveField(f)}
                  onChange={(e) => setter(e.target.value)}
                  className="h-9 font-mono text-sm mt-1"
                  placeholder="0.00"
                />
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Size (lots)</Label>
            <Input type="number" step="0.01" value={size} onChange={(e) => setSize(e.target.value)} className="h-9 font-mono mt-1" />
          </div>
          <div>
            <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fees ($)</Label>
            <Input type="number" step="0.01" value={fees} onChange={(e) => setFees(e.target.value)} className="h-9 font-mono mt-1" />
          </div>
        </div>

        {/* Live preview */}
        {preview && (
          <div className="rounded-lg border border-border/40 bg-background/40 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Risk (at SL)</span>
              <span className="font-mono font-semibold text-red-400">
                {preview.atSL ? `−$${Math.abs(preview.atSL.netPnL).toFixed(2)}` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Reward (at TP)</span>
              <span className="font-mono font-semibold text-emerald-400">
                {preview.atTP ? `+$${preview.atTP.netPnL.toFixed(2)}` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-border/30">
              <span className="text-muted-foreground">R:R</span>
              <span className="font-mono font-bold">
                {preview.planned.rrPlanned != null ? `1 : ${preview.planned.rrPlanned.toFixed(2)}` : "—"}
              </span>
            </div>
            {preview.atSL?.pips != null && (
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{Math.abs(preview.atSL.pips).toFixed(1)} pips risk</span>
                {preview.atTP?.pips != null && <span>{Math.abs(preview.atTP.pips).toFixed(1)} pips reward</span>}
              </div>
            )}
          </div>
        )}


        <Button
          onClick={captureAndSave}
          disabled={saving || createTrade.isPending || !entry || !size}
          className="w-full gap-2 h-11 font-semibold"
          size="lg"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
          {saving ? "Capturing…" : "Capture Chart & Save"}
        </Button>

        <p className="text-[10px] text-muted-foreground text-center leading-relaxed">
          Snapshots the chart with your Entry / SL / TP lines and attaches it to the trade.
        </p>
      </Card>
    </div>
  );
};

export default VisualTradeEntry;
