import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Maximize2, Minimize2, TrendingUp, TrendingDown, BarChart3, Activity } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  change7d: number;
  volume24h: number;
  marketCap: number;
  high24h: number;
  low24h: number;
  rsi: number;
  category: "crypto" | "forex";
  sparkline?: number[];
}

const SYMBOL_MAP: Record<string, string> = {
  BTC: "BINANCE:BTCUSDT",
  ETH: "BINANCE:ETHUSDT",
  BNB: "BINANCE:BNBUSDT",
  XRP: "BINANCE:XRPUSDT",
  SOL: "BINANCE:SOLUSDT",
  ADA: "BINANCE:ADAUSDT",
  DOGE: "BINANCE:DOGEUSDT",
  DOT: "BINANCE:DOTUSDT",
  MATIC: "BINANCE:MATICUSDT",
  LTC: "BINANCE:LTCUSDT",
  AVAX: "BINANCE:AVAXUSDT",
  LINK: "BINANCE:LINKUSDT",
  UNI: "BINANCE:UNIUSDT",
  ATOM: "BINANCE:ATOMUSDT",
  SHIB: "BINANCE:SHIBUSDT",
  TRX: "BINANCE:TRXUSDT",
  NEAR: "BINANCE:NEARUSDT",
  BCH: "BINANCE:BCHUSDT",
  FIL: "BINANCE:FILUSDT",
  APT: "BINANCE:APTUSDT",
  ICP: "BINANCE:ICPUSDT",
  ETC: "BINANCE:ETCUSDT",
  HBAR: "BINANCE:HBARUSDT",
  VET: "BINANCE:VETUSDT",
  MNT: "BINANCE:MNTUSDT",
  IMX: "BINANCE:IMXUSDT",
  ALGO: "BINANCE:ALGOUSDT",
  XLM: "BINANCE:XLMUSDT",
  RENDER: "BINANCE:RENDERUSDT",
  TAO: "BINANCE:TAOUSDT",
  "GBP/USD": "FX:GBPUSD",
  "EUR/USD": "FX:EURUSD",
  "USD/JPY": "FX:USDJPY",
  "AUD/USD": "FX:AUDUSD",
  "USD/CAD": "FX:USDCAD",
  "NZD/USD": "FX:NZDUSD",
  "USD/CHF": "FX:USDCHF",
  "EUR/GBP": "FX:EURGBP",
  "GBP/JPY": "FX:GBPJPY",
  "EUR/JPY": "FX:EURJPY",
};

function getTVSymbol(asset: MarketAsset): string {
  return SYMBOL_MAP[asset.symbol] || SYMBOL_MAP[asset.name] || `BINANCE:${asset.symbol}USDT`;
}

function TradingViewChart({ symbol, height }: { symbol: string; height: number }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol,
      interval: "60",
      timezone: "Etc/UTC",
      theme: "dark",
      style: "1",
      locale: "en",
      hide_top_toolbar: false,
      hide_legend: false,
      allow_symbol_change: true,
      save_image: true,
      calendar: false,
      hide_volume: false,
      studies: [
        "STD;RSI",
        "STD;MACD",
        "STD;Bollinger_Bands",
        "STD;EMA",
      ],
      support_host: "https://www.tradingview.com",
      backgroundColor: "rgba(0, 0, 0, 0)",
      withdateranges: true,
      details: true,
      hotlist: true,
      show_popup_button: true,
      popup_width: "1000",
      popup_height: "650",
      enabled_features: [
        "header_chart_type",
        "header_indicators",
        "header_compare",
        "header_undo_redo",
        "header_screenshot",
        "header_fullscreen_button",
        "drawing_templates",
      ],
    });

    const wrapper = document.createElement("div");
    wrapper.className = "tradingview-widget-container__widget";
    wrapper.style.height = `${height}px`;
    wrapper.style.width = "100%";

    containerRef.current.appendChild(wrapper);
    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [symbol, height]);

  return (
    <div
      ref={containerRef}
      className="tradingview-widget-container rounded-lg overflow-hidden"
      style={{ height: `${height}px`, width: "100%" }}
    />
  );
}

function TechnicalAnalysisWidget({ symbol }: { symbol: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      interval: "1h",
      width: "100%",
      isTransparent: true,
      height: "280",
      symbol,
      showIntervalTabs: true,
      displayMode: "single",
      locale: "en",
      colorTheme: "dark",
    });

    const wrapper = document.createElement("div");
    wrapper.className = "tradingview-widget-container__widget";
    containerRef.current.appendChild(wrapper);
    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [symbol]);

  return <div ref={containerRef} className="w-full" />;
}

const fmt = (n: number) => {
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toLocaleString()}`;
};

const fmtPrice = (n: number) => {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
};

export function AssetDetailPanel({
  asset,
  onClose,
}: {
  asset: MarketAsset;
  onClose: () => void;
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const tvSymbol = getTVSymbol(asset);
  const rangePercent =
    asset.high24h - asset.low24h > 0
      ? ((asset.price - asset.low24h) / (asset.high24h - asset.low24h)) * 100
      : 50;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className={`${
          isFullscreen
            ? "fixed inset-0 z-[100] bg-background"
            : "fixed inset-0 z-50"
        }`}
      >
        {/* Backdrop */}
        {!isFullscreen && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        )}

        <motion.div
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          className={`${
            isFullscreen
              ? "w-full h-full"
              : "absolute bottom-0 left-0 right-0 h-[92vh] rounded-t-2xl"
          } bg-background border-t border-border/40 flex flex-col overflow-hidden`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/30 bg-card/50 backdrop-blur-sm shrink-0">
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold">{asset.symbol}</h2>
                  <Badge variant="outline" className="text-[10px] uppercase">{asset.category}</Badge>
                  <span className="text-xs text-muted-foreground font-mono">{tvSymbol}</span>
                </div>
                <p className="text-xs text-muted-foreground">{asset.name}</p>
              </div>
              <div className="flex items-center gap-4 ml-6">
                <div>
                  <span className="text-xl font-bold font-mono">{fmtPrice(asset.price)}</span>
                  <span className={`ml-2 text-sm font-semibold ${asset.change24h >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {asset.change24h >= 0 ? "+" : ""}{asset.change24h.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setIsFullscreen(!isFullscreen)}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="flex flex-col lg:flex-row h-full">
              {/* Chart */}
              <div className="flex-1 min-h-[400px]">
                <TradingViewChart
                  symbol={tvSymbol}
                  height={isFullscreen ? window.innerHeight - 64 : Math.max(500, window.innerHeight * 0.55)}
                />
              </div>

              {/* Side panel */}
              <div className="lg:w-[340px] border-l border-border/20 bg-card/30 p-4 space-y-4 overflow-y-auto">
                {/* Stats Grid */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Market Stats</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <StatCard icon={<TrendingUp className="w-3.5 h-3.5 text-emerald-400" />} label="24h Change" value={`${asset.change24h >= 0 ? "+" : ""}${asset.change24h.toFixed(2)}%`} color={asset.change24h >= 0 ? "text-emerald-400" : "text-red-400"} />
                    <StatCard icon={<TrendingDown className="w-3.5 h-3.5 text-muted-foreground" />} label="7d Change" value={`${asset.change7d >= 0 ? "+" : ""}${asset.change7d.toFixed(2)}%`} color={asset.change7d >= 0 ? "text-emerald-400" : "text-red-400"} />
                    <StatCard icon={<BarChart3 className="w-3.5 h-3.5 text-muted-foreground" />} label="Volume 24h" value={fmt(asset.volume24h)} />
                    <StatCard icon={<Activity className="w-3.5 h-3.5 text-yellow-400" />} label="RSI (14)" value={asset.rsi.toString()} color={asset.rsi >= 70 ? "text-red-400" : asset.rsi <= 30 ? "text-emerald-400" : "text-yellow-400"} />
                  </div>
                  {asset.marketCap > 0 && (
                    <div className="rounded-lg bg-muted/20 border border-border/20 p-3">
                      <span className="text-[10px] text-muted-foreground uppercase">Market Cap</span>
                      <p className="text-sm font-bold font-mono">{fmt(asset.marketCap)}</p>
                    </div>
                  )}
                </div>

                {/* 24h Range */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">24h Range</h3>
                  <div className="rounded-lg bg-muted/20 border border-border/20 p-3">
                    <div className="flex justify-between text-[10px] text-muted-foreground font-mono mb-1.5">
                      <span>{fmtPrice(asset.low24h)}</span>
                      <span>{fmtPrice(asset.high24h)}</span>
                    </div>
                    <div className="h-2 bg-muted/30 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-red-400 via-yellow-400 to-emerald-400 rounded-full transition-all"
                        style={{ width: `${rangePercent}%` }}
                      />
                    </div>
                    <p className="text-center text-[10px] text-muted-foreground mt-1">Current: {fmtPrice(asset.price)}</p>
                  </div>
                </div>

                {/* Technical Analysis Widget */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Technical Analysis</h3>
                  <div className="rounded-lg bg-muted/20 border border-border/20 overflow-hidden">
                    <TechnicalAnalysisWidget symbol={tvSymbol} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color?: string }) {
  return (
    <div className="rounded-lg bg-muted/20 border border-border/20 p-2.5">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-[10px] text-muted-foreground uppercase">{label}</span>
      </div>
      <p className={`text-sm font-bold font-mono ${color || "text-foreground"}`}>{value}</p>
    </div>
  );
}
