import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

export function haptic(ms = 12) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      (navigator as any).vibrate(ms);
    }
  } catch {
    /* no-op */
  }
}

interface OptionTileProps {
  selected?: boolean;
  onClick: () => void;
  label: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "success" | "danger" | "warning";
  className?: string;
}

const toneRing: Record<string, string> = {
  default: "border-primary/60 bg-primary/10 shadow-[0_0_0_1px_hsl(var(--primary)/0.4),0_8px_30px_-12px_hsl(var(--primary)/0.6)]",
  success: "border-success/60 bg-success/10 shadow-[0_0_0_1px_hsl(var(--success)/0.4),0_8px_30px_-12px_hsl(var(--success)/0.6)]",
  danger: "border-destructive/60 bg-destructive/10 shadow-[0_0_0_1px_hsl(var(--destructive)/0.4),0_8px_30px_-12px_hsl(var(--destructive)/0.6)]",
  warning: "border-amber-400/60 bg-amber-400/10 shadow-[0_0_0_1px_hsl(45_93%_58%/0.4),0_8px_30px_-12px_hsl(45_93%_58%/0.6)]",
};

const toneText: Record<string, string> = {
  default: "text-primary",
  success: "text-success",
  danger: "text-destructive",
  warning: "text-amber-400",
};

export const OptionTile = ({
  selected,
  onClick,
  label,
  hint,
  icon,
  tone = "default",
  className,
}: OptionTileProps) => (
  <button
    type="button"
    aria-pressed={!!selected}
    onClick={() => {
      haptic();
      onClick();
    }}
    className={cn(
      "group relative flex w-full flex-col items-start gap-1 rounded-xl border border-border/60 bg-muted/20 px-3 py-3 text-left",
      "transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary/40 hover:bg-muted/40 active:translate-y-0 active:scale-[0.98]",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      selected && toneRing[tone],
      className
    )}
  >
    <div className="flex w-full items-center gap-2">
      {icon && <span className={cn("shrink-0 transition-colors", selected ? toneText[tone] : "text-muted-foreground")}>{icon}</span>}
      <span className={cn("text-sm font-semibold leading-tight", selected ? toneText[tone] : "text-foreground")}>{label}</span>
      <Check
        className={cn(
          "ml-auto h-4 w-4 transition-all duration-200",
          selected ? cn("scale-100 opacity-100", toneText[tone]) : "scale-50 opacity-0"
        )}
      />
    </div>
    {hint && <span className="text-[11px] leading-tight text-muted-foreground">{hint}</span>}
  </button>
);

interface SectionCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  step?: number;
  children: ReactNode;
  className?: string;
}

export const SectionCard = ({ title, subtitle, icon, step, children, className }: SectionCardProps) => (
  <section
    className={cn(
      "rounded-2xl border border-border/60 bg-background/40 p-4 backdrop-blur-sm transition-colors hover:border-primary/30 md:p-5",
      className
    )}
  >
    <header className="mb-4 flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
        {icon ?? <span className="text-xs font-bold">{step ?? ""}</span>}
      </div>
      <div>
        <h2 className="text-base font-semibold tracking-tight md:text-lg">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </header>
    {children}
  </section>
);
