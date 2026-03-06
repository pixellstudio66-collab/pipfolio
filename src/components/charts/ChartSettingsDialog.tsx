import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  CandlestickChart, TrendingUp, Ruler, Palette, BarChart3, CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChartSettings {
  // Candles
  chartStyle: string;
  colorByPrevClose: boolean;
  bodyColor: string;
  borderColor: string;
  wickColor: string;
  bodyColorDown: string;
  borderColorDown: string;
  wickColorDown: string;
  // Status line
  showSymbolName: boolean;
  showOHLC: boolean;
  showBarChange: boolean;
  showVolume: boolean;
  showIndicatorTitles: boolean;
  // Scales
  showPriceScale: boolean;
  showTimeScale: boolean;
  showCountdown: boolean;
  lockScale: boolean;
  autoScale: boolean;
  logScale: boolean;
  percentScale: boolean;
  // Canvas
  showGrid: boolean;
  showCrosshair: boolean;
  showWatermark: boolean;
  backgroundColor: string;
  gridColor: string;
  // Trading
  showTrades: boolean;
  showOrders: boolean;
  showPositions: boolean;
  showPnL: boolean;
  // Events
  showDividends: boolean;
  showSplits: boolean;
  showEarnings: boolean;
  showEconomic: boolean;
  // General
  timezone: string;
  precision: string;
}

export const DEFAULT_CHART_SETTINGS: ChartSettings = {
  chartStyle: "candles",
  colorByPrevClose: false,
  bodyColor: "#26a69a",
  borderColor: "#26a69a",
  wickColor: "#26a69a",
  bodyColorDown: "#ef5350",
  borderColorDown: "#ef5350",
  wickColorDown: "#ef5350",
  showSymbolName: true,
  showOHLC: true,
  showBarChange: true,
  showVolume: true,
  showIndicatorTitles: true,
  showPriceScale: true,
  showTimeScale: true,
  showCountdown: false,
  lockScale: false,
  autoScale: true,
  logScale: false,
  percentScale: false,
  showGrid: true,
  showCrosshair: true,
  showWatermark: true,
  backgroundColor: "#131722",
  gridColor: "#1e222d",
  showTrades: true,
  showOrders: true,
  showPositions: true,
  showPnL: true,
  showDividends: true,
  showSplits: true,
  showEarnings: true,
  showEconomic: false,
  timezone: "exchange",
  precision: "default",
};

const CHART_STYLES = [
  { value: "candles", label: "Candles" },
  { value: "bars", label: "Bars" },
  { value: "hollow", label: "Hollow Candles" },
  { value: "heikinashi", label: "Heikin Ashi" },
  { value: "line", label: "Line" },
  { value: "area", label: "Area" },
  { value: "baseline", label: "Baseline" },
];

const TIMEZONES = [
  { value: "exchange", label: "Exchange" },
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "New York" },
  { value: "America/Chicago", label: "Chicago" },
  { value: "Europe/London", label: "London" },
  { value: "Europe/Berlin", label: "Berlin" },
  { value: "Asia/Tokyo", label: "Tokyo" },
  { value: "Asia/Hong_Kong", label: "Hong Kong" },
  { value: "Asia/Singapore", label: "Singapore" },
  { value: "Australia/Sydney", label: "Sydney" },
];

const tabs = [
  { id: "symbol", label: "Symbol", icon: CandlestickChart },
  { id: "status", label: "Status line", icon: TrendingUp },
  { id: "scales", label: "Scales and lines", icon: Ruler },
  { id: "canvas", label: "Canvas", icon: Palette },
  { id: "trading", label: "Trading", icon: BarChart3 },
  { id: "events", label: "Events", icon: CalendarDays },
] as const;

type TabId = (typeof tabs)[number]["id"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: ChartSettings;
  onApply: (settings: ChartSettings) => void;
}

function ColorSwatch({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  return (
    <label className="relative w-7 h-7 rounded-md border border-border/40 cursor-pointer overflow-hidden shrink-0">
      <input
        type="color"
        value={color}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
      />
      <div className="w-full h-full rounded-md" style={{ backgroundColor: color }} />
    </label>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-foreground/90">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

export function ChartSettingsDialog({ open, onOpenChange, settings, onApply }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("symbol");
  const [local, setLocal] = useState<ChartSettings>({ ...settings });

  const update = <K extends keyof ChartSettings>(key: K, value: ChartSettings[K]) => {
    setLocal((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApply(local);
    onOpenChange(false);
  };

  const handleReset = () => {
    setLocal({ ...DEFAULT_CHART_SETTINGS });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/30">
          <DialogTitle className="text-lg">Chart Settings</DialogTitle>
        </DialogHeader>

        <div className="flex min-h-[420px]">
          {/* Sidebar tabs */}
          <div className="w-48 border-r border-border/30 py-2 shrink-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left",
                    activeTab === tab.id
                      ? "bg-primary/10 text-primary border-l-2 border-primary font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/40 border-l-2 border-transparent"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="flex-1 px-6 py-4 overflow-y-auto">
            {activeTab === "symbol" && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Chart Style</h3>
                <SettingRow label="Style">
                  <Select value={local.chartStyle} onValueChange={(v) => update("chartStyle", v)}>
                    <SelectTrigger className="w-40 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHART_STYLES.map((s) => (
                        <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </SettingRow>

                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-5 mb-3">Candles</h3>
                <SettingRow label="Color bars based on previous close">
                  <Checkbox checked={local.colorByPrevClose} onCheckedChange={(c) => update("colorByPrevClose", !!c)} />
                </SettingRow>
                <SettingRow label="Body">
                  <div className="flex items-center gap-2">
                    <ColorSwatch color={local.bodyColor} onChange={(c) => update("bodyColor", c)} />
                    <ColorSwatch color={local.bodyColorDown} onChange={(c) => update("bodyColorDown", c)} />
                  </div>
                </SettingRow>
                <SettingRow label="Borders">
                  <div className="flex items-center gap-2">
                    <ColorSwatch color={local.borderColor} onChange={(c) => update("borderColor", c)} />
                    <ColorSwatch color={local.borderColorDown} onChange={(c) => update("borderColorDown", c)} />
                  </div>
                </SettingRow>
                <SettingRow label="Wick">
                  <div className="flex items-center gap-2">
                    <ColorSwatch color={local.wickColor} onChange={(c) => update("wickColor", c)} />
                    <ColorSwatch color={local.wickColorDown} onChange={(c) => update("wickColorDown", c)} />
                  </div>
                </SettingRow>

                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-5 mb-3">Data Modification</h3>
                <SettingRow label="Precision">
                  <Select value={local.precision} onValueChange={(v) => update("precision", v)}>
                    <SelectTrigger className="w-32 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default" className="text-xs">Default</SelectItem>
                      <SelectItem value="2" className="text-xs">2 decimals</SelectItem>
                      <SelectItem value="4" className="text-xs">4 decimals</SelectItem>
                      <SelectItem value="5" className="text-xs">5 decimals</SelectItem>
                    </SelectContent>
                  </Select>
                </SettingRow>
                <SettingRow label="Timezone">
                  <Select value={local.timezone} onValueChange={(v) => update("timezone", v)}>
                    <SelectTrigger className="w-40 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value} className="text-xs">{tz.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </SettingRow>
              </div>
            )}

            {activeTab === "status" && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Status Line</h3>
                <SettingRow label="Show symbol name">
                  <Switch checked={local.showSymbolName} onCheckedChange={(c) => update("showSymbolName", c)} />
                </SettingRow>
                <SettingRow label="Show OHLC values">
                  <Switch checked={local.showOHLC} onCheckedChange={(c) => update("showOHLC", c)} />
                </SettingRow>
                <SettingRow label="Show bar change">
                  <Switch checked={local.showBarChange} onCheckedChange={(c) => update("showBarChange", c)} />
                </SettingRow>
                <SettingRow label="Show volume">
                  <Switch checked={local.showVolume} onCheckedChange={(c) => update("showVolume", c)} />
                </SettingRow>
                <SettingRow label="Show indicator titles">
                  <Switch checked={local.showIndicatorTitles} onCheckedChange={(c) => update("showIndicatorTitles", c)} />
                </SettingRow>
              </div>
            )}

            {activeTab === "scales" && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Scales</h3>
                <SettingRow label="Show price scale">
                  <Switch checked={local.showPriceScale} onCheckedChange={(c) => update("showPriceScale", c)} />
                </SettingRow>
                <SettingRow label="Show time scale">
                  <Switch checked={local.showTimeScale} onCheckedChange={(c) => update("showTimeScale", c)} />
                </SettingRow>
                <SettingRow label="Countdown to bar close">
                  <Switch checked={local.showCountdown} onCheckedChange={(c) => update("showCountdown", c)} />
                </SettingRow>

                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-5 mb-3">Scale Options</h3>
                <SettingRow label="Auto scale">
                  <Switch checked={local.autoScale} onCheckedChange={(c) => update("autoScale", c)} />
                </SettingRow>
                <SettingRow label="Lock price to bar ratio">
                  <Switch checked={local.lockScale} onCheckedChange={(c) => update("lockScale", c)} />
                </SettingRow>
                <SettingRow label="Logarithmic scale">
                  <Switch checked={local.logScale} onCheckedChange={(c) => update("logScale", c)} />
                </SettingRow>
                <SettingRow label="Percentage scale">
                  <Switch checked={local.percentScale} onCheckedChange={(c) => update("percentScale", c)} />
                </SettingRow>
              </div>
            )}

            {activeTab === "canvas" && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Display</h3>
                <SettingRow label="Show grid lines">
                  <Switch checked={local.showGrid} onCheckedChange={(c) => update("showGrid", c)} />
                </SettingRow>
                <SettingRow label="Show crosshair">
                  <Switch checked={local.showCrosshair} onCheckedChange={(c) => update("showCrosshair", c)} />
                </SettingRow>
                <SettingRow label="Show watermark">
                  <Switch checked={local.showWatermark} onCheckedChange={(c) => update("showWatermark", c)} />
                </SettingRow>

                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-5 mb-3">Colors</h3>
                <SettingRow label="Background color">
                  <ColorSwatch color={local.backgroundColor} onChange={(c) => update("backgroundColor", c)} />
                </SettingRow>
                <SettingRow label="Grid color">
                  <ColorSwatch color={local.gridColor} onChange={(c) => update("gridColor", c)} />
                </SettingRow>
              </div>
            )}

            {activeTab === "trading" && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Trading</h3>
                <SettingRow label="Show trades on chart">
                  <Switch checked={local.showTrades} onCheckedChange={(c) => update("showTrades", c)} />
                </SettingRow>
                <SettingRow label="Show orders">
                  <Switch checked={local.showOrders} onCheckedChange={(c) => update("showOrders", c)} />
                </SettingRow>
                <SettingRow label="Show positions">
                  <Switch checked={local.showPositions} onCheckedChange={(c) => update("showPositions", c)} />
                </SettingRow>
                <SettingRow label="Show P&L">
                  <Switch checked={local.showPnL} onCheckedChange={(c) => update("showPnL", c)} />
                </SettingRow>
              </div>
            )}

            {activeTab === "events" && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Events</h3>
                <SettingRow label="Dividends">
                  <Switch checked={local.showDividends} onCheckedChange={(c) => update("showDividends", c)} />
                </SettingRow>
                <SettingRow label="Stock splits">
                  <Switch checked={local.showSplits} onCheckedChange={(c) => update("showSplits", c)} />
                </SettingRow>
                <SettingRow label="Earnings">
                  <Switch checked={local.showEarnings} onCheckedChange={(c) => update("showEarnings", c)} />
                </SettingRow>
                <SettingRow label="Economic events">
                  <Switch checked={local.showEconomic} onCheckedChange={(c) => update("showEconomic", c)} />
                </SettingRow>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="px-6 py-3 border-t border-border/30 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={handleReset} className="text-xs">
            Reset to defaults
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button size="sm" onClick={handleApply}>Apply</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
