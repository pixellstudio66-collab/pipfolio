import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Maximize2, Minimize2, Star, StarOff } from "lucide-react";

export const INSTRUMENT_MAP: Record<string, { tvSymbol: string; category: string }> = {
  // Forex
  "EUR/USD": { tvSymbol: "FX:EURUSD", category: "Forex" },
  "GBP/USD": { tvSymbol: "FX:GBPUSD", category: "Forex" },
  "USD/JPY": { tvSymbol: "FX:USDJPY", category: "Forex" },
  "USD/CHF": { tvSymbol: "FX:USDCHF", category: "Forex" },
  "AUD/USD": { tvSymbol: "FX:AUDUSD", category: "Forex" },
  "USD/CAD": { tvSymbol: "FX:USDCAD", category: "Forex" },
  "NZD/USD": { tvSymbol: "FX:NZDUSD", category: "Forex" },
  "EUR/GBP": { tvSymbol: "FX:EURGBP", category: "Forex" },
  "EUR/JPY": { tvSymbol: "FX:EURJPY", category: "Forex" },
  "GBP/JPY": { tvSymbol: "FX:GBPJPY", category: "Forex" },
  "EUR/CHF": { tvSymbol: "FX:EURCHF", category: "Forex" },
  "AUD/JPY": { tvSymbol: "FX:AUDJPY", category: "Forex" },
  "GBP/AUD": { tvSymbol: "FX:GBPAUD", category: "Forex" },
  "EUR/AUD": { tvSymbol: "FX:EURAUD", category: "Forex" },
  "CHF/JPY": { tvSymbol: "FX:CHFJPY", category: "Forex" },
  "CAD/JPY": { tvSymbol: "FX:CADJPY", category: "Forex" },
  "NZD/JPY": { tvSymbol: "FX:NZDJPY", category: "Forex" },
  "GBP/CAD": { tvSymbol: "FX:GBPCAD", category: "Forex" },
  "GBP/CHF": { tvSymbol: "FX:GBPCHF", category: "Forex" },
  "GBP/NZD": { tvSymbol: "FX:GBPNZD", category: "Forex" },
  // Crypto
  "BTC/USD": { tvSymbol: "BITSTAMP:BTCUSD", category: "Crypto" },
  "ETH/USD": { tvSymbol: "BITSTAMP:ETHUSD", category: "Crypto" },
  "BNB/USD": { tvSymbol: "BINANCE:BNBUSDT", category: "Crypto" },
  "XRP/USD": { tvSymbol: "BITSTAMP:XRPUSD", category: "Crypto" },
  "SOL/USD": { tvSymbol: "COINBASE:SOLUSD", category: "Crypto" },
  "ADA/USD": { tvSymbol: "COINBASE:ADAUSD", category: "Crypto" },
  "DOGE/USD": { tvSymbol: "COINBASE:DOGEUSD", category: "Crypto" },
  "DOT/USD": { tvSymbol: "COINBASE:DOTUSD", category: "Crypto" },
  "MATIC/USD": { tvSymbol: "COINBASE:MATICUSD", category: "Crypto" },
  "LTC/USD": { tvSymbol: "BITSTAMP:LTCUSD", category: "Crypto" },
  "AVAX/USD": { tvSymbol: "COINBASE:AVAXUSD", category: "Crypto" },
  "LINK/USD": { tvSymbol: "COINBASE:LINKUSD", category: "Crypto" },
  // Indices
  "S&P 500": { tvSymbol: "FOREXCOM:SPXUSD", category: "Indices" },
  "NASDAQ 100": { tvSymbol: "PEPPERSTONE:NAS100", category: "Indices" },
  "Dow Jones": { tvSymbol: "FOREXCOM:DJI", category: "Indices" },
  "DAX 40": { tvSymbol: "PEPPERSTONE:GER40", category: "Indices" },
  "FTSE 100": { tvSymbol: "PEPPERSTONE:UK100", category: "Indices" },
  "Nikkei 225": { tvSymbol: "TVC:NI225", category: "Indices" },
  "Russell 2000": { tvSymbol: "FOREXCOM:RUSS2000", category: "Indices" },
  // Commodities
  "Gold": { tvSymbol: "TVC:GOLD", category: "Commodities" },
  "Silver": { tvSymbol: "TVC:SILVER", category: "Commodities" },
  "Crude Oil": { tvSymbol: "TVC:USOIL", category: "Commodities" },
  "Natural Gas": { tvSymbol: "PEPPERSTONE:NATGAS", category: "Commodities" },
  "Copper": { tvSymbol: "TVC:COPPER", category: "Commodities" },
  "Platinum": { tvSymbol: "TVC:PLATINUM", category: "Commodities" },
};

const CATEGORIES = ["All", "Forex", "Crypto", "Indices", "Commodities"];

export function TradingViewWidget({ symbol, height = 400, theme = "dark", interval = "60", chartStyle = "1" }: { symbol: string; height?: number; theme?: string; interval?: string; chartStyle?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const currentSrcRef = useRef<string>("");

  // Build iframe src
  const buildSrc = (sym: string, intv: string, thm: string, style: string) => {
    const params = new URLSearchParams({
      symbol: sym,
      interval: intv,
      timezone: "Etc/UTC",
      theme: thm,
      style: style,
      locale: "en",
      toolbar_bg: "rgba(0,0,0,0)",
      enable_publishing: "false",
      withdateranges: "true",
      hide_side_toolbar: "false",
      allow_symbol_change: "true",
      save_image: "true",
      details: "true",
      hotlist: "true",
      calendar: "false",
      show_popup_button: "true",
      popup_width: "1000",
      popup_height: "650",
      studies: "RSI@tv-basicstudies,MACD@tv-basicstudies,BB@tv-basicstudies,MAExp@tv-basicstudies",
      hide_volume: "false",
    });
    const frameId = `tradingview_chart_${sym.replace(/[^a-zA-Z0-9]/g, '')}`;
    return `https://s.tradingview.com/widgetembed/?${params.toString()}#%7B%22frameElementId%22%3A%22${frameId}%22%2C%22symbol%22%3A%22${encodeURIComponent(sym)}%22%2C%22interval%22%3A%22${intv}%22%2C%22hidetoptoolbar%22%3A%220%22%2C%22hidesidetoolbar%22%3A%220%22%2C%22symboledit%22%3A%221%22%2C%22saveimage%22%3A%221%22%2C%22toolbarbg%22%3A%22rgba(0%2C0%2C0%2C0)%22%2C%22studies%22%3A%22RSI%40tv-basicstudies%2CMACD%40tv-basicstudies%22%2C%22theme%22%3A%22${thm}%22%2C%22style%22%3A%22${style}%22%2C%22timezone%22%3A%22Etc%2FUTC%22%2C%22withdateranges%22%3A%221%22%2C%22showpopupbutton%22%3A%221%22%2C%22studies_overrides%22%3A%22%7B%7D%22%2C%22overrides%22%3A%22%7B%7D%22%2C%22enabled_features%22%3A%22%5B%5D%22%2C%22disabled_features%22%3A%22%5B%5D%22%2C%22locale%22%3A%22en%22%7D`;
  };

  // Only recreate iframe when symbol changes (drawings are per-symbol anyway)
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const src = buildSrc(symbol, interval, theme, chartStyle);
    currentSrcRef.current = src;

    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.style.width = "100%";
    iframe.style.height = `${height}px`;
    iframe.style.border = "none";
    iframe.allowFullscreen = true;
    iframe.id = `tradingview_chart_${symbol.replace(/[^a-zA-Z0-9]/g, '')}`;
    iframeRef.current = iframe;

    containerRef.current.appendChild(iframe);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      iframeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol]);

  // Update height without recreating iframe
  useEffect(() => {
    if (iframeRef.current) {
      iframeRef.current.style.height = `${height}px`;
    }
  }, [height]);

  // For theme/interval/style changes, update src only if they change (will lose drawings but unavoidable)
  useEffect(() => {
    if (!iframeRef.current) return;
    const newSrc = buildSrc(symbol, interval, theme, chartStyle);
    if (newSrc !== currentSrcRef.current) {
      currentSrcRef.current = newSrc;
      iframeRef.current.src = newSrc;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interval, theme, chartStyle]);

  return (
    <div
      ref={containerRef}
      className="tradingview-widget-container rounded-lg overflow-hidden"
      style={{ height: `${height}px`, width: "100%" }}
    />
  );
}

export function LiveChartsPanel() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedInstrument, setSelectedInstrument] = useState<string | null>("Gold");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("liveChartFavorites") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("liveChartFavorites", JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (name: string) => {
    setFavorites((prev) =>
      prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]
    );
  };

  const filteredInstruments = Object.entries(INSTRUMENT_MAP).filter(([name, data]) => {
    const matchesCategory = activeCategory === "All" || data.category === activeCategory;
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Sort: favorites first
  filteredInstruments.sort((a, b) => {
    const aFav = favorites.includes(a[0]) ? -1 : 0;
    const bFav = favorites.includes(b[0]) ? -1 : 0;
    return aFav - bFav;
  });

  const selectedData = selectedInstrument ? INSTRUMENT_MAP[selectedInstrument] : null;

  return (
    <div className="space-y-4">
      {/* Chart Area */}
      {selectedData && (
        <div className={`rounded-xl border border-border/30 bg-card/50 backdrop-blur-sm overflow-hidden ${isFullscreen ? "fixed inset-0 z-[100] rounded-none" : ""}`}>
          <div className="flex items-center justify-between px-4 py-2 border-b border-border/20">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground">{selectedInstrument}</span>
              <Badge variant="outline" className="text-[10px]">{selectedData.category}</Badge>
              <span className="text-xs text-muted-foreground font-mono">{selectedData.tvSymbol}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setIsFullscreen(!isFullscreen)}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
          </div>
          <TradingViewWidget symbol={selectedData.tvSymbol} height={isFullscreen ? window.innerHeight - 48 : 500} />
        </div>
      )}

      {/* Instrument Selector */}
      <div className="rounded-xl border border-border/30 bg-card/50 backdrop-blur-sm p-4">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search instruments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background/50 border-border/30 h-9"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {CATEGORIES.map((cat) => (
              <Button
                key={cat}
                variant={activeCategory === cat ? "default" : "outline"}
                size="sm"
                className="h-9 text-xs"
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-[320px] overflow-y-auto pr-1">
          {filteredInstruments.map(([name, data]) => {
            const isFav = favorites.includes(name);
            const isActive = selectedInstrument === name;
            return (
              <div
                key={name}
                onClick={() => setSelectedInstrument(name)}
                className={`group relative flex items-center gap-2 p-2.5 rounded-lg border text-left transition-all text-xs font-medium cursor-pointer
                  ${isActive
                    ? "bg-primary/15 border-primary/50 text-primary shadow-sm"
                    : "bg-background/30 border-border/20 text-foreground/80 hover:bg-muted/50 hover:border-border/40"
                  }`}
              >
                <span className="truncate flex-1">{name}</span>
                <span
                  role="button"
                  onClick={(e) => { e.stopPropagation(); toggleFavorite(name); }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 cursor-pointer"
                >
                  {isFav ? (
                    <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                  ) : (
                    <StarOff className="w-3 h-3 text-muted-foreground" />
                  )}
                </span>
              </div>
            );
          })}
          {filteredInstruments.length === 0 && (
            <p className="col-span-full text-center text-muted-foreground text-sm py-8">No instruments found</p>
          )}
        </div>
      </div>
    </div>
  );
}
