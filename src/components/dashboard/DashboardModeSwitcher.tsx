import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, LayoutGrid, RotateCcw, Sliders, Sparkles, Layers } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  ALL_WIDGETS,
  DashboardMode,
  WIDGET_META,
  WidgetId,
} from "@/hooks/useDashboardLayout";

const MODES: { id: DashboardMode; label: string; icon: typeof LayoutGrid; hint: string }[] = [
  { id: "classic", label: "Classic", icon: Layers, hint: "The original dashboard blocks" },
  { id: "simple", label: "Simple", icon: LayoutGrid, hint: "Just the essentials" },
  { id: "advanced", label: "Advanced", icon: Sparkles, hint: "Everything, institutional grade" },
];

interface Props {
  mode: DashboardMode;
  setMode: (m: DashboardMode) => void;
  layout: WidgetId[];
  toggleWidget: (id: WidgetId) => void;
  moveWidget: (id: WidgetId, dir: -1 | 1) => void;
  resetLayout: () => void;
}

export const DashboardModeSwitcher = ({
  mode,
  setMode,
  layout,
  toggleWidget,
  moveWidget,
  resetLayout,
}: Props) => {
  const hidden = ALL_WIDGETS.filter((w) => !layout.includes(w));

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2 backdrop-blur-xl shadow-[0_8px_32px_-12px_rgba(0,0,0,0.6)]">
      <div className="relative flex items-center gap-1 rounded-xl bg-white/[0.03] p-1">
        {MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              title={m.hint}
              className={`relative z-10 flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="pf-mode-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 -z-10 rounded-lg border border-white/15 bg-gradient-to-b from-white/15 to-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                />
              )}
              <m.icon className="h-3.5 w-3.5" />
              {m.label}
            </button>
          );
        })}
      </div>

      {mode !== "classic" && (
        <Sheet>
          <SheetTrigger asChild>
            <button className="ml-auto flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-muted-foreground backdrop-blur-xl transition-colors hover:text-foreground sm:text-sm">
              <Sliders className="h-3.5 w-3.5" />
              Widget designer
            </button>
          </SheetTrigger>
          <SheetContent className="w-full overflow-y-auto border-white/10 bg-background/80 backdrop-blur-2xl sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Widget designer</SheetTitle>
              <SheetDescription>
                Turn cards on or off and reorder them. Saved for the {mode} view.
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 space-y-2">
              {layout.map((id, i) => (
                <div
                  key={id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur-xl"
                >
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => moveWidget(id, -1)}
                      disabled={i === 0}
                      className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-25"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => moveWidget(id, 1)}
                      disabled={i === layout.length - 1}
                      className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-25"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{WIDGET_META[id].label}</p>
                    <p className="truncate text-xs text-muted-foreground">{WIDGET_META[id].description}</p>
                  </div>
                  <Switch checked onCheckedChange={() => toggleWidget(id)} />
                </div>
              ))}
            </div>

            {hidden.length > 0 && (
              <>
                <p className="mt-6 text-xs uppercase tracking-widest text-muted-foreground">Hidden</p>
                <div className="mt-2 space-y-2">
                  {hidden.map((id) => (
                    <div
                      key={id}
                      className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-muted-foreground">{WIDGET_META[id].label}</p>
                        <p className="truncate text-xs text-muted-foreground/70">{WIDGET_META[id].description}</p>
                      </div>
                      <Switch checked={false} onCheckedChange={() => toggleWidget(id)} />
                    </div>
                  ))}
                </div>
              </>
            )}

            <Button variant="ghost" onClick={resetLayout} className="mt-6 w-full gap-2">
              <RotateCcw className="h-3.5 w-3.5" /> Reset to default
            </Button>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
};
