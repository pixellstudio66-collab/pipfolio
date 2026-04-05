import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft, Plus, X, Search, Columns2, Columns3, Square, Grid2X2,
  Settings, Save, FolderOpen, Trash2, Sun, Moon, Star, CandlestickChart, Zap
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TradingViewWidget, INSTRUMENT_MAP } from "@/components/charts/LiveChartsPanel";
import { useChartLayouts, type ChartLayout } from "@/hooks/useChartLayouts";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { ChartSettingsDialog, DEFAULT_CHART_SETTINGS, type ChartSettings } from "@/components/charts/ChartSettingsDialog";
import { ChartAnalysisDashboard } from "@/components/charts/ChartAnalysisDashboard";

type Layout = "1" | "2h" | "2v" | "3" | "4";

const LAYOUT_OPTIONS: { value: Layout; icon: React.ReactNode; label: string }[] = [
  { value: "1", icon: <Square className="w-4 h-4" />, label: "Single" },
  { value: "2h", icon: <Columns2 className="w-4 h-4" />, label: "2 Side-by-Side" },
  { value: "2v", icon: <Columns2 className="w-4 h-4 rotate-90" />, label: "2 Stacked" },
  { value: "3", icon: <Columns3 className="w-4 h-4" />, label: "3 Columns" },
  { value: "4", icon: <Grid2X2 className="w-4 h-4" />, label: "4 Grid" },
];

const INTERVAL_OPTIONS = [
  { value: "1", label: "1m" },
  { value: "5", label: "5m" },
  { value: "15", label: "15m" },
  { value: "30", label: "30m" },
  { value: "60", label: "1H" },
  { value: "240", label: "4H" },
  { value: "D", label: "1D" },
  { value: "W", label: "1W" },
];

const DEFAULT_SYMBOLS = ["FX:EURUSD", "TVC:GOLD", "BITSTAMP:BTCUSD", "FOREXCOM:SPXUSD"];

export default function Charts() {
  const navigate = useNavigate();
  const [layout, setLayout] = useState<Layout>("2h");
  const [panels, setPanels] = useState<string[]>([DEFAULT_SYMBOLS[0], DEFAULT_SYMBOLS[1]]);
  const [searchOpen, setSearchOpen] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [chartTheme, setChartTheme] = useState<"dark" | "light">("dark");
  const [chartInterval, setChartInterval] = useState("60");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chartSettingsOpen, setChartSettingsOpen] = useState(false);
  const [chartSettings, setChartSettings] = useState<ChartSettings>(() => {
    try {
      const saved = localStorage.getItem("chart-settings");
      return saved ? { ...DEFAULT_CHART_SETTINGS, ...JSON.parse(saved) } : DEFAULT_CHART_SETTINGS;
    } catch { return DEFAULT_CHART_SETTINGS; }
  });
  const [analysisPanelOpen, setAnalysisPanelOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveAsDefault, setSaveAsDefault] = useState(false);

  const { layouts, saveLayout, deleteLayout, getDefaultLayout } = useChartLayouts();

  // Load default layout on mount
  useEffect(() => {
    const def = getDefaultLayout();
    if (def) {
      setLayout(def.layout as Layout);
      setPanels(def.panels);
      setChartTheme(def.chart_theme as "dark" | "light");
      setChartInterval(def.chart_interval);
    }
  }, [layouts.length]); // only on first load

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

  const loadLayout = (l: ChartLayout) => {
    setLayout(l.layout as Layout);
    setPanels(l.panels);
    setChartTheme(l.chart_theme as "dark" | "light");
    setChartInterval(l.chart_interval);
  };

  const handleSave = () => {
    if (!saveName.trim()) return;
    saveLayout(saveName.trim(), layout, panels, chartTheme, chartInterval, saveAsDefault);
    setSaveDialogOpen(false);
    setSaveName("");
    setSaveAsDefault(false);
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
    <div className={`h-screen flex flex-col overflow-hidden ${chartTheme === "light" ? "bg-white text-black" : "bg-background text-foreground"}`}>
      {/* Toolbar */}
      <div className={`flex items-center gap-2 px-3 py-2 border-b shrink-0 ${chartTheme === "light" ? "border-gray-200 bg-gray-50" : "border-border/30 bg-card/80 backdrop-blur-sm"}`}>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-sm font-bold tracking-wide mr-2">CHARTS</h1>

        {/* Layout switcher */}
        <div className={`flex items-center gap-1 border rounded-lg p-0.5 ${chartTheme === "light" ? "border-gray-200 bg-white" : "border-border/30 bg-background/50"}`}>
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

        {/* Interval */}
        <div className={`flex items-center gap-0.5 border rounded-lg p-0.5 ${chartTheme === "light" ? "border-gray-200 bg-white" : "border-border/30 bg-background/50"}`}>
          {INTERVAL_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              variant={chartInterval === opt.value ? "default" : "ghost"}
              size="sm"
              className="h-7 px-2 text-[10px] font-semibold"
              onClick={() => setChartInterval(opt.value)}
            >
              {opt.label}
            </Button>
          ))}
        </div>

        {panels.length < maxPanels && (
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={addPanel}>
            <Plus className="w-3 h-3" /> Add
          </Button>
        )}

        <div className="flex-1" />

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setChartTheme(chartTheme === "dark" ? "light" : "dark")}
          title={`Switch to ${chartTheme === "dark" ? "light" : "dark"} theme`}
        >
          {chartTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>

        {/* Save/Load layouts */}
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSaveDialogOpen(true)} title="Save layout">
          <Save className="w-4 h-4" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8" title="Load layout">
              <FolderOpen className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {layouts.length === 0 && (
              <DropdownMenuItem disabled className="text-xs text-muted-foreground">No saved layouts</DropdownMenuItem>
            )}
            {layouts.map((l) => (
              <DropdownMenuItem key={l.id} className="flex items-center justify-between group" onClick={() => loadLayout(l)}>
                <span className="flex items-center gap-2 text-xs">
                  {l.is_default && <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />}
                  {l.name}
                </span>
                <button
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive"
                  onClick={(e) => { e.stopPropagation(); deleteLayout(l.id); }}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Chart Settings */}
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setChartSettingsOpen(true)} title="Chart Settings">
          <CandlestickChart className="w-4 h-4" />
        </Button>

        {/* AI Analysis */}
        <Button
          variant={analysisPanelOpen ? "default" : "ghost"}
          size="icon"
          className="h-8 w-8"
          onClick={() => setAnalysisPanelOpen(!analysisPanelOpen)}
          title="AI Analysis"
        >
          <Zap className="w-4 h-4" />
        </Button>

        {/* Settings */}
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSettingsOpen(!settingsOpen)} title="Settings">
          <Settings className="w-4 h-4" />
        </Button>

        {/* Active symbols */}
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

      {/* Settings panel */}
      {settingsOpen && (
        <div className={`flex items-center gap-6 px-4 py-2 border-b shrink-0 text-xs ${chartTheme === "light" ? "border-gray-200 bg-gray-50" : "border-border/30 bg-card/60 backdrop-blur-sm"}`}>
          <div className="flex items-center gap-2">
            <Label className="text-xs">Theme</Label>
            <div className="flex items-center gap-1.5">
              <Sun className="w-3 h-3" />
              <Switch
                checked={chartTheme === "dark"}
                onCheckedChange={(checked) => setChartTheme(checked ? "dark" : "light")}
              />
              <Moon className="w-3 h-3" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-xs">Default Interval</Label>
            <select
              value={chartInterval}
              onChange={(e) => setChartInterval(e.target.value)}
              className={`h-7 text-xs rounded-md px-2 border ${chartTheme === "light" ? "bg-white border-gray-200" : "bg-background/50 border-border/30"}`}
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-xs">Layout</Label>
            <select
              value={layout}
              onChange={(e) => handleLayoutChange(e.target.value as Layout)}
              className={`h-7 text-xs rounded-md px-2 border ${chartTheme === "light" ? "bg-white border-gray-200" : "bg-background/50 border-border/30"}`}
            >
              {LAYOUT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Symbol picker overlay */}
      {searchOpen !== null && (
        <div className={`absolute top-12 right-4 z-50 w-72 rounded-xl border shadow-2xl p-3 ${chartTheme === "light" ? "border-gray-200 bg-white" : "border-border/30 bg-card/95 backdrop-blur-md"}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold">Panel {searchOpen + 1} — Select Symbol</span>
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
              className="pl-8 h-8 text-xs"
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

      {/* Chart Panels + Analysis Sidebar */}
      <div className="flex-1 flex min-h-0">
        <div className={`flex-1 grid ${gridClass} gap-0.5 min-h-0 ${chartTheme === "light" ? "bg-gray-200" : "bg-border/20"}`}>
          {panels.map((sym, i) => {
            const name = Object.entries(INSTRUMENT_MAP).find(([, d]) => d.tvSymbol === sym)?.[0] || sym;
            return (
              <div key={`${sym}-${i}`} className={`relative min-h-0 flex flex-col overflow-hidden ${chartTheme === "light" ? "bg-white" : "bg-card/50"}`}>
                <div className={`flex items-center justify-between px-2 py-1 border-b shrink-0 ${chartTheme === "light" ? "border-gray-100" : "border-border/20"}`}>
                  <button
                    className="text-[11px] font-semibold opacity-80 hover:text-primary transition-colors"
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
                  <TradingViewWidget
                    symbol={sym}
                    height={
                      layout === "1" ? window.innerHeight - 90
                      : layout === "2v" || layout === "4" ? Math.floor((window.innerHeight - 90) / 2)
                      : window.innerHeight - 90
                    }
                    theme={chartTheme}
                    interval={chartInterval}
                    chartStyle={
                      chartSettings.chartStyle === "candles" ? "1"
                      : chartSettings.chartStyle === "bars" ? "0"
                      : chartSettings.chartStyle === "hollow" ? "9"
                      : chartSettings.chartStyle === "heikinashi" ? "8"
                      : chartSettings.chartStyle === "line" ? "2"
                      : chartSettings.chartStyle === "area" ? "3"
                      : chartSettings.chartStyle === "baseline" ? "10"
                      : "1"
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* AI Analysis Panel */}
        {analysisPanelOpen && (
          <div className="w-80 shrink-0 border-l border-border/30">
            <ChartAnalysisDashboard
              symbol={panels[0]}
              interval={chartInterval}
              onClose={() => setAnalysisPanelOpen(false)}
            />
          </div>
        )}
      </div>

      {/* Save Layout Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save Chart Layout</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-sm">Layout Name</Label>
              <Input
                placeholder="e.g. Forex Analysis"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={saveAsDefault} onCheckedChange={setSaveAsDefault} />
              <Label className="text-sm">Set as default workspace</Label>
            </div>
            <p className="text-xs text-muted-foreground">
              Saves current layout ({LAYOUT_OPTIONS.find(o => o.value === layout)?.label}), {panels.length} panel(s), {chartTheme} theme, {INTERVAL_OPTIONS.find(o => o.value === chartInterval)?.label} interval
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!saveName.trim()}>Save Layout</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Chart Settings Dialog */}
      <ChartSettingsDialog
        open={chartSettingsOpen}
        onOpenChange={setChartSettingsOpen}
        settings={chartSettings}
        onApply={(s) => {
          setChartSettings(s);
          localStorage.setItem("chart-settings", JSON.stringify(s));
        }}
      />
    </div>
  );
}
