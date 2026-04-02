import { useState, useEffect, useMemo } from "react";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Activity,
  Zap,
  RefreshCw,
  Star,
  StarOff,
  Filter,
} from "lucide-react";
import { AssetDetailPanel } from "@/components/screener/AssetDetailPanel";
import {
  TickerTapeWidget,
  StockHeatmapWidget,
  CryptoHeatmapWidget,
  ForexHeatmapWidget,
  EconomicCalendarWidget,
  MarketOverviewWidget,
  TimelineWidget,
} from "@/components/screener/TradingViewWidgets";

// --- Types ---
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

type SortKey = "symbol" | "price" | "change24h" | "change7d" | "volume24h" | "marketCap" | "rsi";
type SortDir = "asc" | "desc";

// --- RSI calculation from sparkline data ---
function calculateRSI(prices: number[], period = 14): number {
  if (prices.length < period + 1) return 50;
  const changes = prices.slice(-period - 1).map((p, i, a) => (i === 0 ? 0 : p - a[i - 1])).slice(1);
  let gains = 0, losses = 0;
  changes.forEach((c) => { if (c > 0) gains += c; else losses += Math.abs(c); });
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Math.round(100 - 100 / (1 + rs));
}

// --- Forex mock data (no free real-time forex API without key) ---
const forexPairs: MarketAsset[] = [
  { id: "gbpusd", symbol: "GBP/USD", name: "British Pound / US Dollar", price: 1.3035, change24h: 0.34, change7d: 1.12, volume24h: 8_200_000_000, marketCap: 0, high24h: 1.3052, low24h: 1.2974, rsi: 62, category: "forex" },
  { id: "eurusd", symbol: "EUR/USD", name: "Euro / US Dollar", price: 1.1123, change24h: 0.18, change7d: 0.85, volume24h: 12_500_000_000, marketCap: 0, high24h: 1.1145, low24h: 1.1090, rsi: 55, category: "forex" },
  { id: "usdjpy", symbol: "USD/JPY", name: "US Dollar / Japanese Yen", price: 145.82, change24h: -0.86, change7d: -1.45, volume24h: 9_800_000_000, marketCap: 0, high24h: 147.10, low24h: 145.50, rsi: 38, category: "forex" },
  { id: "audusd", symbol: "AUD/USD", name: "Australian Dollar / US Dollar", price: 0.6721, change24h: 0.52, change7d: 1.88, volume24h: 4_200_000_000, marketCap: 0, high24h: 0.6735, low24h: 0.6680, rsi: 67, category: "forex" },
  { id: "usdcad", symbol: "USD/CAD", name: "US Dollar / Canadian Dollar", price: 1.3542, change24h: -0.22, change7d: -0.65, volume24h: 5_100_000_000, marketCap: 0, high24h: 1.3580, low24h: 1.3520, rsi: 44, category: "forex" },
  { id: "nzdusd", symbol: "NZD/USD", name: "New Zealand Dollar / US Dollar", price: 0.6198, change24h: 0.41, change7d: 1.32, volume24h: 2_300_000_000, marketCap: 0, high24h: 0.6210, low24h: 0.6165, rsi: 59, category: "forex" },
  { id: "usdchf", symbol: "USD/CHF", name: "US Dollar / Swiss Franc", price: 0.8645, change24h: -0.15, change7d: -0.78, volume24h: 3_800_000_000, marketCap: 0, high24h: 0.8670, low24h: 0.8625, rsi: 42, category: "forex" },
  { id: "eurgbp", symbol: "EUR/GBP", name: "Euro / British Pound", price: 0.8535, change24h: -0.12, change7d: -0.34, volume24h: 3_100_000_000, marketCap: 0, high24h: 0.8550, low24h: 0.8520, rsi: 48, category: "forex" },
  { id: "gbpjpy", symbol: "GBP/JPY", name: "British Pound / Japanese Yen", price: 190.12, change24h: -0.55, change7d: -0.28, volume24h: 4_500_000_000, marketCap: 0, high24h: 191.20, low24h: 189.80, rsi: 41, category: "forex" },
  { id: "eurjpy", symbol: "EUR/JPY", name: "Euro / Japanese Yen", price: 162.18, change24h: -0.68, change7d: -0.62, volume24h: 5_600_000_000, marketCap: 0, high24h: 163.40, low24h: 161.90, rsi: 36, category: "forex" },
];

function ScreenerContent() {
  const { isCollapsed } = useSidebarState();
  const [assets, setAssets] = useState<MarketAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("volume24h");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [category, setCategory] = useState<"all" | "crypto" | "forex">("all");
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    const saved = localStorage.getItem("screener-favorites");
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<MarketAsset | null>(null);
  // Fetch crypto data from CoinGecko
  useEffect(() => {
    const fetchCrypto = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=30&page=1&sparkline=true&price_change_percentage=24h,7d"
        );
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        const crypto: MarketAsset[] = data.map((c: any) => ({
          id: c.id,
          symbol: c.symbol.toUpperCase(),
          name: c.name,
          price: c.current_price,
          change24h: c.price_change_percentage_24h ?? 0,
          change7d: c.price_change_percentage_7d_in_currency ?? 0,
          volume24h: c.total_volume,
          marketCap: c.market_cap,
          high24h: c.high_24h,
          low24h: c.low_24h,
          rsi: calculateRSI(c.sparkline_in_7d?.price ?? []),
          category: "crypto" as const,
          sparkline: c.sparkline_in_7d?.price,
        }));
        setAssets([...crypto, ...forexPairs]);
      } catch {
        // Fallback with forex only
        setAssets([...forexPairs]);
      }
      setLoading(false);
    };
    fetchCrypto();
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      localStorage.setItem("screener-favorites", JSON.stringify([...next]));
      return next;
    });
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  const filtered = useMemo(() => {
    let list = assets;
    if (category !== "all") list = list.filter((a) => a.category === category);
    if (search) list = list.filter((a) => a.symbol.toLowerCase().includes(search.toLowerCase()) || a.name.toLowerCase().includes(search.toLowerCase()));
    if (showFavoritesOnly) list = list.filter((a) => favorites.has(a.id));
    list.sort((a, b) => {
      const av = a[sortKey] as number;
      const bv = b[sortKey] as number;
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return list;
  }, [assets, category, search, sortKey, sortDir, showFavoritesOnly, favorites]);

  // Stats
  const topGainer = useMemo(() => [...assets].sort((a, b) => b.change24h - a.change24h)[0], [assets]);
  const topLoser = useMemo(() => [...assets].sort((a, b) => a.change24h - b.change24h)[0], [assets]);
  const highestVol = useMemo(() => [...assets].sort((a, b) => b.volume24h - a.volume24h)[0], [assets]);
  const overbought = useMemo(() => assets.filter((a) => a.rsi >= 70).length, [assets]);
  const oversold = useMemo(() => assets.filter((a) => a.rsi <= 30).length, [assets]);

  const fmt = (n: number) => {
    if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
    if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
    return `$${n.toLocaleString()}`;
  };

  const fmtPrice = (n: number | null | undefined) => {
    if (n == null) return "—";
    if (n >= 1000) return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    if (n >= 1) return `$${n.toFixed(4)}`;
    return `$${n.toFixed(6)}`;
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === "asc" ? <ArrowUp className="w-3 h-3 text-primary" /> : <ArrowDown className="w-3 h-3 text-primary" />;
  };

  const getRSIColor = (rsi: number) => {
    if (rsi >= 70) return "text-red-400 bg-red-500/10";
    if (rsi <= 30) return "text-emerald-400 bg-emerald-500/10";
    return "text-yellow-400 bg-yellow-500/10";
  };

  const getRSILabel = (rsi: number) => {
    if (rsi >= 70) return "Overbought";
    if (rsi <= 30) return "Oversold";
    return "Neutral";
  };

  // Mini sparkline SVG
  const Sparkline = ({ data, positive }: { data?: number[]; positive: boolean }) => {
    if (!data || data.length < 2) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const w = 80, h = 28;
    const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ");
    return (
      <svg width={w} height={h} className="inline-block">
        <polyline fill="none" stroke={positive ? "#34d399" : "#f87171"} strokeWidth={1.5} points={points} />
      </svg>
    );
  };

  return (
    <div className="min-h-screen bg-background/80">
      <NotionSidebar />
      <main
        className="transition-all duration-300 ease-in-out p-6"
        style={{ marginLeft: isCollapsed ? 64 : 256 }}
      >
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <Activity className="w-7 h-7 text-primary" />
            <h1 className="text-2xl font-bold">Market Screener</h1>
            <Badge variant="outline" className="text-[10px] font-bold">LIVE</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Real-time market data across crypto & forex pairs</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <Card className="p-3 bg-card/60 backdrop-blur border-border/40">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Top Gainer
            </div>
            {topGainer && (
              <div>
                <span className="font-bold text-sm">{topGainer.symbol}</span>
                <span className="ml-2 text-emerald-400 text-sm font-semibold">+{topGainer.change24h.toFixed(2)}%</span>
              </div>
            )}
          </Card>
          <Card className="p-3 bg-card/60 backdrop-blur border-border/40">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <TrendingDown className="w-3.5 h-3.5 text-red-400" /> Top Loser
            </div>
            {topLoser && (
              <div>
                <span className="font-bold text-sm">{topLoser.symbol}</span>
                <span className="ml-2 text-red-400 text-sm font-semibold">{topLoser.change24h.toFixed(2)}%</span>
              </div>
            )}
          </Card>
          <Card className="p-3 bg-card/60 backdrop-blur border-border/40">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <BarChart3 className="w-3.5 h-3.5 text-muted-foreground" /> Highest Volume
            </div>
            {highestVol && (
              <div>
                <span className="font-bold text-sm">{highestVol.symbol}</span>
                <span className="ml-2 text-muted-foreground text-xs">{fmt(highestVol.volume24h)}</span>
              </div>
            )}
          </Card>
          <Card className="p-3 bg-card/60 backdrop-blur border-border/40">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Zap className="w-3.5 h-3.5 text-red-400" /> Overbought (RSI≥70)
            </div>
            <span className="font-bold text-lg text-red-400">{overbought}</span>
          </Card>
          <Card className="p-3 bg-card/60 backdrop-blur border-border/40">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Zap className="w-3.5 h-3.5 text-emerald-400" /> Oversold (RSI≤30)
            </div>
            <span className="font-bold text-lg text-emerald-400">{oversold}</span>
          </Card>
        </div>

        {/* Filters */}
        <Card className="p-4 bg-card/60 backdrop-blur border-border/40 mb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search symbol or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-background/60 h-9"
              />
            </div>
            <Tabs value={category} onValueChange={(v) => setCategory(v as any)}>
              <TabsList className="h-9">
                <TabsTrigger value="all" className="text-xs px-3">All</TabsTrigger>
                <TabsTrigger value="crypto" className="text-xs px-3">Crypto</TabsTrigger>
                <TabsTrigger value="forex" className="text-xs px-3">Forex</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button
              variant={showFavoritesOnly ? "default" : "outline"}
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            >
              <Star className="w-3.5 h-3.5" />
              Watchlist
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 500); }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <span className="text-xs text-muted-foreground ml-auto">{filtered.length} assets</span>
          </div>
        </Card>

        {/* Table */}
        <Card className="bg-card/60 backdrop-blur border-border/40 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40 bg-muted/20">
                  <th className="text-left px-3 py-3 w-10"></th>
                  <th className="text-left px-3 py-3 cursor-pointer select-none" onClick={() => handleSort("symbol")}>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      Symbol <SortIcon col="symbol" />
                    </div>
                  </th>
                  <th className="text-right px-3 py-3 cursor-pointer select-none" onClick={() => handleSort("price")}>
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      Price <SortIcon col="price" />
                    </div>
                  </th>
                  <th className="text-right px-3 py-3 cursor-pointer select-none" onClick={() => handleSort("change24h")}>
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      24h % <SortIcon col="change24h" />
                    </div>
                  </th>
                  <th className="text-right px-3 py-3 cursor-pointer select-none hidden md:table-cell" onClick={() => handleSort("change7d")}>
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      7d % <SortIcon col="change7d" />
                    </div>
                  </th>
                  <th className="text-center px-3 py-3 hidden lg:table-cell">
                    <span className="text-xs font-semibold text-muted-foreground uppercase">7d Chart</span>
                  </th>
                  <th className="text-right px-3 py-3 cursor-pointer select-none" onClick={() => handleSort("volume24h")}>
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      Volume <SortIcon col="volume24h" />
                    </div>
                  </th>
                  <th className="text-right px-3 py-3 cursor-pointer select-none hidden md:table-cell" onClick={() => handleSort("marketCap")}>
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      Mkt Cap <SortIcon col="marketCap" />
                    </div>
                  </th>
                  <th className="text-center px-3 py-3 cursor-pointer select-none" onClick={() => handleSort("rsi")}>
                    <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      RSI <SortIcon col="rsi" />
                    </div>
                  </th>
                  <th className="text-right px-3 py-3 hidden lg:table-cell">
                    <span className="text-xs font-semibold text-muted-foreground uppercase">24h Range</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/20">
                      {Array.from({ length: 10 }).map((_, j) => (
                        <td key={j} className="px-3 py-3">
                          <div className="h-4 bg-muted/40 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-muted-foreground">
                      No assets match your filters
                    </td>
                  </tr>
                ) : (
                  filtered.map((asset) => {
                    const isFav = favorites.has(asset.id);
                    const rangePercent = asset.high24h - asset.low24h > 0
                      ? ((asset.price - asset.low24h) / (asset.high24h - asset.low24h)) * 100
                      : 50;

                      return (
                        <tr
                          key={asset.id}
                          className="border-b border-border/10 hover:bg-muted/10 transition-colors group cursor-pointer"
                          onClick={() => setSelectedAsset(asset)}
                        >
                        {/* Favorite */}
                        <td className="px-3 py-2.5">
                          <button onClick={() => toggleFavorite(asset.id)} className="opacity-40 group-hover:opacity-100 transition-opacity">
                            {isFav ? <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" /> : <StarOff className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                        {/* Symbol */}
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div>
                              <span className="font-bold text-foreground">{asset.symbol}</span>
                              <Badge variant="outline" className="ml-2 text-[9px] px-1 py-0 font-medium uppercase">
                                {asset.category}
                              </Badge>
                            </div>
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate max-w-[160px]">{asset.name}</div>
                        </td>
                        {/* Price */}
                        <td className="text-right px-3 py-2.5 font-mono font-semibold text-foreground">
                          {fmtPrice(asset.price)}
                        </td>
                        {/* 24h */}
                        <td className="text-right px-3 py-2.5">
                          <span className={`font-semibold ${asset.change24h >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {asset.change24h >= 0 ? "+" : ""}{asset.change24h.toFixed(2)}%
                          </span>
                        </td>
                        {/* 7d */}
                        <td className="text-right px-3 py-2.5 hidden md:table-cell">
                          <span className={`font-semibold ${asset.change7d >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {asset.change7d >= 0 ? "+" : ""}{asset.change7d.toFixed(2)}%
                          </span>
                        </td>
                        {/* Sparkline */}
                        <td className="text-center px-3 py-2.5 hidden lg:table-cell">
                          <Sparkline data={asset.sparkline} positive={asset.change7d >= 0} />
                        </td>
                        {/* Volume */}
                        <td className="text-right px-3 py-2.5 font-mono text-muted-foreground text-xs">
                          {fmt(asset.volume24h)}
                        </td>
                        {/* Market Cap */}
                        <td className="text-right px-3 py-2.5 font-mono text-muted-foreground text-xs hidden md:table-cell">
                          {asset.marketCap > 0 ? fmt(asset.marketCap) : "—"}
                        </td>
                        {/* RSI */}
                        <td className="text-center px-3 py-2.5">
                          <div className="flex flex-col items-center gap-0.5">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${getRSIColor(asset.rsi)}`}>
                              {asset.rsi}
                            </span>
                            <span className="text-[9px] text-muted-foreground">{getRSILabel(asset.rsi)}</span>
                          </div>
                        </td>
                        {/* 24h Range */}
                        <td className="px-3 py-2.5 hidden lg:table-cell">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-muted-foreground font-mono">{fmtPrice(asset.low24h)}</span>
                            <div className="flex-1 h-1.5 bg-muted/30 rounded-full overflow-hidden min-w-[60px]">
                              <div
                                className="h-full bg-gradient-to-r from-red-400 via-yellow-400 to-emerald-400 rounded-full"
                                style={{ width: `${rangePercent}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">{fmtPrice(asset.high24h)}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Ticker Tape */}
        <div className="mt-6 rounded-xl overflow-hidden border border-border/30 bg-card/40 backdrop-blur">
          <TickerTapeWidget />
        </div>

        {/* TradingView Widgets Grid */}
        <div className="mt-6 space-y-6">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold">Market Intelligence</h2>
            <Badge variant="outline" className="text-[9px]">TRADINGVIEW</Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <StockHeatmapWidget />
            <CryptoHeatmapWidget />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ForexHeatmapWidget />
            <EconomicCalendarWidget />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MarketOverviewWidget />
            <TimelineWidget />
          </div>
        </div>

        <div className="mt-3 mb-8 text-xs text-muted-foreground text-center">
          Crypto data from CoinGecko • Forex data simulated • RSI calculated from 7d price history • Widgets powered by TradingView
        </div>

        {/* Detail Panel */}
        {selectedAsset && (
          <AssetDetailPanel asset={selectedAsset} onClose={() => setSelectedAsset(null)} />
        )}
      </main>
    </div>
  );
}

const MarketScreener = () => (
  <SidebarStateProvider>
    <ScreenerContent />
  </SidebarStateProvider>
);

export default MarketScreener;
