import { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const HINTS: Record<string, string> = {
  "Net P&L": "Total result of closed trades after fees.",
  "Win Rate": "Share of closed trades that finished in profit.",
  "Profit Factor": "Gross profit divided by gross loss. Above 1 means profitable.",
  "Journaled Trades": "Every trade logged in your journal.",
};

export const PF_COLORS = {
  green: "#00D964",
  greenSoft: "rgba(0,217,100,0.15)",
  red: "#F0424D",
  redSoft: "rgba(240,66,77,0.15)",
  purple: "#8B5CF6",
  blue: "#3B82F6",
  orange: "#F97316",
  grid: "rgba(255,255,255,0.05)",
  axis: "#6B7280",
};

export const PfCard = ({
  children,
  className,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) => (
  <div
    onClick={onClick}
    className={cn(
      "rounded-2xl border border-[rgba(255,255,255,0.06)] bg-[#131316] p-5 sm:p-6 transition-colors hover:bg-[#18181C]",
      className
    )}
  >
    {children}
  </div>
);

export const PfLabel = ({ children }: { children: ReactNode }) => (
  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#9CA3AF]">{children}</p>
);

export const PfSectionTitle = ({ children, icon }: { children: ReactNode; icon?: ReactNode }) => (
  <div className="flex items-center gap-2.5">
    {icon && (
      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.04] text-[#8B5CF6]">{icon}</span>
    )}
    <h2 className="text-lg font-semibold text-[#F5F5F5] sm:text-xl">{children}</h2>
  </div>
);

export const PfDelta = ({ value, suffix = "%" }: { value: number; suffix?: string }) => {
  const up = value >= 0;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
      style={{
        background: up ? PF_COLORS.greenSoft : PF_COLORS.redSoft,
        color: up ? PF_COLORS.green : PF_COLORS.red,
      }}
    >
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {up ? "+" : ""}
      {value}
      {suffix}
    </span>
  );
};

export const PfStatCard = ({
  icon,
  label,
  value,
  valueColor,
  delta,
  subtext,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  valueColor?: string;
  delta?: number;
  subtext?: string;
}) => {
  const card = (
  <PfCard className="h-full">
    <span className="mb-4 grid h-10 w-10 place-items-center rounded-full bg-white/[0.05] text-[#9CA3AF]">
      {icon}
    </span>
    <PfLabel>{label}</PfLabel>
    <p
      className="mt-1.5 text-[28px] font-bold leading-none tabular-nums sm:text-[32px]"
      style={{ color: valueColor ?? "#F5F5F5" }}
    >
      {value}
    </p>
    <div className="mt-3 flex items-center gap-2">
      {delta !== undefined && <PfDelta value={delta} />}
      {subtext && <span className="text-xs text-[#6B7280]">{subtext}</span>}
    </div>
  </PfCard>
  );
  return HINTS[label] ? (
    <Tooltip><TooltipTrigger asChild><div tabIndex={0} className="h-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">{card}</div></TooltipTrigger><TooltipContent className="max-w-[260px]">{HINTS[label]}</TooltipContent></Tooltip>
  ) : card;
};

export const PfPills = ({
  options,
  value,
  onChange,
}: {
  options: readonly string[];
  value: string;
  onChange: (v: any) => void;
}) => (
  <div className="inline-flex rounded-full bg-white/[0.04] p-1">
    {options.map((o) => (
      <button
        key={o}
        onClick={() => onChange(o)}
        className={cn(
          "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
          value === o ? "bg-white/10 text-[#F5F5F5]" : "text-[#9CA3AF] hover:text-[#F5F5F5]"
        )}
      >
        {o}
      </button>
    ))}
  </div>
);

export const PfTooltip = ({ active, payload, label, prefix = "$" }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0A0A0B]/95 px-3 py-2 text-xs shadow-xl">
      {label !== undefined && <p className="mb-1 text-[#9CA3AF]">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="font-semibold tabular-nums" style={{ color: p.color || p.fill || "#F5F5F5" }}>
          {p.name}: {prefix}
          {Number(p.value).toLocaleString()}
        </p>
      ))}
    </div>
  );
};

export const PfMiniStat = ({
  label,
  value,
  color,
  sub,
}: {
  label: string;
  value: string;
  color?: string;
  sub?: string;
}) => (
  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
    <p className="text-[10px] uppercase tracking-wider text-[#6B7280]">{label}</p>
    <p className="mt-1 text-base font-bold tabular-nums" style={{ color: color ?? "#F5F5F5" }}>
      {value}
    </p>
    {sub && <p className="mt-0.5 text-[10px] text-[#6B7280]">{sub}</p>}
  </div>
);

export const PfCallout = ({ tone = "red", children }: { tone?: "red" | "orange"; children: ReactNode }) => (
  <div
    className="mt-4 rounded-xl border px-4 py-3 text-sm"
    style={{
      borderColor: tone === "red" ? "rgba(240,66,77,0.25)" : "rgba(249,115,22,0.25)",
      background: tone === "red" ? PF_COLORS.redSoft : "rgba(249,115,22,0.1)",
      color: tone === "red" ? "#FCA5A5" : "#FDBA74",
    }}
  >
    {children}
  </div>
);
