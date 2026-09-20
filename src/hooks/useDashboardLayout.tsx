import { useCallback, useEffect, useMemo, useState } from "react";

export type DashboardMode = "classic" | "simple" | "advanced";

export type WidgetId =
  | "topRow"
  | "heroKPIs"
  | "coach"
  | "insights"
  | "radar"
  | "activity"
  | "kpiStrip"
  | "equity"
  | "commandGrid"
  | "heatmaps";

export const WIDGET_META: Record<WidgetId, { label: string; description: string }> = {
  topRow: { label: "Today & Balance", description: "Today, balance, streak, monthly, extremes" },
  heroKPIs: { label: "Hero KPIs", description: "Headline performance numbers" },
  coach: { label: "AI Companion", description: "Coach bubble with live nudges" },
  insights: { label: "AI Insights Feed", description: "Live discoveries from your trades" },
  radar: { label: "Trade Score Radar", description: "Multi-factor score shape" },
  activity: { label: "Activity Heatmap", description: "Trading days calendar heatmap" },
  kpiStrip: { label: "KPI Strip", description: "Compact secondary metrics" },
  equity: { label: "Equity Curve", description: "Interactive balance over time" },
  commandGrid: { label: "Command KPI Grid", description: "Full institutional metric grid" },
  heatmaps: { label: "Heatmap Suite", description: "Session, day and pair heatmaps" },
};

export const ALL_WIDGETS: WidgetId[] = [
  "topRow",
  "heroKPIs",
  "coach",
  "insights",
  "radar",
  "activity",
  "kpiStrip",
  "equity",
  "commandGrid",
  "heatmaps",
];

const SIMPLE_DEFAULT: WidgetId[] = ["topRow", "heroKPIs", "equity", "activity"];

const MODE_KEY = "pf.dashboard.mode";
const layoutKey = (mode: DashboardMode) => `pf.dashboard.layout.${mode}`;

const defaultsFor = (mode: DashboardMode): WidgetId[] =>
  mode === "simple" ? SIMPLE_DEFAULT : ALL_WIDGETS;

const readLayout = (mode: DashboardMode): WidgetId[] => {
  try {
    const raw = localStorage.getItem(layoutKey(mode));
    if (!raw) return defaultsFor(mode);
    const parsed = JSON.parse(raw) as WidgetId[];
    const clean = parsed.filter((w) => ALL_WIDGETS.includes(w));
    return clean.length ? clean : defaultsFor(mode);
  } catch {
    return defaultsFor(mode);
  }
};

export const useDashboardLayout = () => {
  const [mode, setModeState] = useState<DashboardMode>(() => {
    const saved = localStorage.getItem(MODE_KEY) as DashboardMode | null;
    return saved === "classic" || saved === "simple" || saved === "advanced" ? saved : "advanced";
  });
  const [layout, setLayout] = useState<WidgetId[]>(() => readLayout(mode));

  useEffect(() => {
    localStorage.setItem(MODE_KEY, mode);
    setLayout(readLayout(mode));
  }, [mode]);

  const persist = useCallback(
    (next: WidgetId[]) => {
      setLayout(next);
      localStorage.setItem(layoutKey(mode), JSON.stringify(next));
    },
    [mode]
  );

  const toggleWidget = useCallback(
    (id: WidgetId) => {
      const next = layout.includes(id)
        ? layout.filter((w) => w !== id)
        : [...layout, id].sort((a, b) => ALL_WIDGETS.indexOf(a) - ALL_WIDGETS.indexOf(b));
      persist(next);
    },
    [layout, persist]
  );

  const moveWidget = useCallback(
    (id: WidgetId, dir: -1 | 1) => {
      const i = layout.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= layout.length) return;
      const next = [...layout];
      [next[i], next[j]] = [next[j], next[i]];
      persist(next);
    },
    [layout, persist]
  );

  const resetLayout = useCallback(() => persist(defaultsFor(mode)), [mode, persist]);

  const isVisible = useMemo(() => (id: WidgetId) => layout.includes(id), [layout]);

  return {
    mode,
    setMode: setModeState,
    layout,
    isVisible,
    toggleWidget,
    moveWidget,
    resetLayout,
  };
};
