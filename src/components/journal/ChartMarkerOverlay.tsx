import { TradeScreenshot } from "@/components/TradeScreenshot";

interface MarkerOverlayProps {
  path: string | null | undefined;
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  target: number | null;
  direction: "long" | "short" | null;
  className?: string;
}

/**
 * Renders a trade screenshot with a legend strip of markers beneath.
 * We cannot pixel-position on the chart without OHLC data, so we render
 * a clean, readable marker legend below the image instead.
 */
export const ChartMarkerOverlay = ({
  path,
  entryPrice,
  exitPrice,
  stopLoss,
  target,
  direction,
  className,
}: MarkerOverlayProps) => {
  const markers = [
    { label: "Entry", value: entryPrice, color: "bg-blue-500/90 text-white" },
    exitPrice != null && { label: "Exit", value: exitPrice, color: "bg-purple-500/90 text-white" },
    stopLoss != null && { label: "SL", value: stopLoss, color: "bg-red-500/90 text-white" },
    target != null && { label: "TP", value: target, color: "bg-emerald-500/90 text-white" },
  ].filter(Boolean) as { label: string; value: number; color: string }[];

  if (!path) {
    return (
      <div className={`bg-muted/30 rounded-lg flex items-center justify-center text-xs text-muted-foreground ${className || "h-40"}`}>
        No chart uploaded
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <TradeScreenshot path={path} className={className || "max-h-48 w-full"} />
        {direction && (
          <span
            className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
              direction === "long" ? "bg-emerald-600/90 text-white" : "bg-red-600/90 text-white"
            }`}
          >
            {direction}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {markers.map((m) => {
          const abs = Math.abs(m.value);
          const decimals = abs >= 1000 ? 2 : abs >= 10 ? 3 : 4;
          const formatted = m.value.toLocaleString(undefined, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          });
          return (
            <span
              key={m.label}
              className={`px-2 py-0.5 rounded text-[10px] font-medium max-w-full truncate ${m.color}`}
              title={`${m.label} ${formatted}`}
            >
              {m.label} {formatted}
            </span>
          );
        })}
      </div>
    </div>
  );
};
