import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Plus, X, Search, Columns2, Columns3, Square, Grid2X2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TradingViewWidget, INSTRUMENT_MAP } from "@/components/charts/LiveChartsPanel";

type Layout = "1" | "2h" | "2v" | "3" | "4";

const LAYOUT_OPTIONS: { value: Layout; icon: React.ReactNode; label: string }[] = [
  { value: "1", icon: <Square className="w-4 h-4" />, label: "Single" },
  { value: "2h", icon: <Columns2 className="w-4 h-4" />, label: "2 Side-by-Side" },
  { value: "2v", icon: <Columns2 className="w-4 h-4 rotate-90" />, label: "2 Stacked" },
  { value: "3", icon: <Columns3 className="w-4 h-4" />, label: "3 Columns" },
  { value: "4", icon: <Grid2X2 className="w-4 h-4" />, label: "4 Grid" },
];

const DEFAULT_SYMBOLS = ["FX:EURUSD", "TVC:GOLD", "BITSTAMP:BTCUSD", "FOREXCOM:SPXUSD"];

export default function Charts() {
  const navigate = useNavigate();
  const [layout, setLayout] = useState<Layout>("2h");
  const [panels, setPanels] = useState<string[]>([DEFAULT_SYMBOLS[0], DEFAULT_SYMBOLS[1]]);
  const [searchOpen, setSearchOpen] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const maxPanels = layout === "1" ? 1 : layout === "2h" || layout === "2v" ? 2 : layout === "3" ? 3 : 4;

  const handleLayoutChange = (newLayout: Layout) => {
    setLayout(newLayout);
    const max = newLayout === "1" ? 1 : newLayout === "2h" || newLayout === "2v" ? 2 : newLayout === "3" ? 3 : 4;
    if (panels.length > max) {
      setPanels(panels.slice(0, max));
    } else if (panels.length < max) {
      const extras = DEFAULT_SYMBOLS.filter(s => !panels.includes(s)).slice(0, max - panels.length);
      setPanels([...panels, ...extras]);
    }
  };

  const changeSymbol = (index: number, tvSymbol: string) => {
    const next = [...panels];
    next[index] = tvSymbol;
    setPanels(next);
    setSearchOpen(null);
    setSearch("");
  };

  const addPanel = () => {
    if (panels.length < maxPanels) {
      const next = DEFAULT_SYMBOLS.find(s => !panels.includes(s)) || DEFAULT_SYMBOLS[0];
      setPanels([...panels, next]);
    }
  };

  const removePanel = (index: number) => {
    if (panels.length > 1) {
      setPanels(panels.filter((_, i) => i !== index));
    }
  };

  const filteredInstruments = Object.entries(INSTRUMENT_MAP).filter(([name]) =>
    name.toLowerCase().includes(search.toLowerCase())
  );

  const gridClass =
    layout === "1" ? "grid-cols-1 grid-rows-1"
    : layout === "2h" ? "grid-cols-2 grid-rows-1"
    : layout === "2v" ? "grid-cols-1 grid-rows-2"
    : layout === "3" ? "grid-cols-3 grid-rows-1"
    : "grid-cols-2 grid-rows-2";

  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/30 bg-card/80 backdrop-blur-sm shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-sm font-bold tracking-wide mr-4">CHARTS WORKSPACE</h1>

        <div className="flex items-center gap-1 border border-border/30 rounded-lg p-0.5 bg-background/50">
          {LAYOUT_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              variant={layout === opt.value ? "default" : "ghost"}
              size="icon"
              className="h-7 w-7"
              onClick={() => handleLayoutChange(opt.value)}
              title={opt.label}
            >
              {opt.icon}
            </Button>
          ))}
        </div>

        {panels.length < maxPanels && (
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={addPanel}>
            <Plus className="w-3 h-3" /> Add Panel
          </Button>
        )}

        <div className="flex-1" />

        <div className="flex items-center gap-1.5">
          {panels.map((sym, i) => {
            const name = Object.entries(INSTRUMENT_MAP).find(([, d]) => d.tvSymbol === sym)?.[0] || sym;
            return (
              <Badge key={i} variant="secondary" className="text-[10px] gap-1 cursor-pointer" onClick={() => setSearchOpen(i)}>
                {name}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* Symbol picker overlay */}
      {searchOpen !== null && (
        <div className="absolute top-12 right-4 z-50 w-72 rounded-xl border border-border/30 bg-card/95 backdrop-blur-md shadow-2xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-foreground">Panel {searchOpen + 1} — Select Symbol</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setSearchOpen(null); setSearch(""); }}>
              <X className="w-3 h-3" />
            </Button>
          </div>
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs bg-background/50"
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto space-y-0.5">
            {filteredInstruments.map(([name, data]) => (
              <button
                key={name}
                className="w-full text-left px-2.5 py-1.5 rounded-md text-xs hover:bg-muted/60 transition-colors flex justify-between items-center"
                onClick={() => changeSymbol(searchOpen, data.tvSymbol)}
              >
                <span className="font-medium">{name}</span>
                <Badge variant="outline" className="text-[9px]">{data.category}</Badge>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chart Panels */}
      <div className={`flex-1 grid ${gridClass} gap-0.5 bg-border/20 min-h-0`}>
        {panels.map((sym, i) => {
          const name = Object.entries(INSTRUMENT_MAP).find(([, d]) => d.tvSymbol === sym)?.[0] || sym;
          return (
            <div key={`${sym}-${i}`} className="relative bg-card/50 min-h-0 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-2 py-1 border-b border-border/20 shrink-0">
                <button
                  className="text-[11px] font-semibold text-foreground/80 hover:text-primary transition-colors"
                  onClick={() => setSearchOpen(i)}
                >
                  {name}
                </button>
                {panels.length > 1 && (
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => removePanel(i)}>
                    <X className="w-3 h-3" />
                  </Button>
                )}
              </div>
              <div className="flex-1 min-h-0">
                <TradingViewWidget symbol={sym} height={
                  layout === "1" ? window.innerHeight - 90
                  : layout === "2v" || layout === "4" ? Math.floor((window.innerHeight - 90) / 2)
                  : window.innerHeight - 90
                } />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
