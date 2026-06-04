import { forwardRef } from "react";

export interface PerformanceCardData {
  username?: string | null;
  rangeLabel?: string;
  winPct: number;
  lossPct: number;
  totalProfit: number;
  totalLoss: number;
  bars: number[]; // signed P&L per period
  winRate: number;
  totalTrades: number;
  bestTrade: number;
  avgTrade: number;
  currency?: string;
}

interface Props { data: PerformanceCardData }

const fmt = (n: number, c = "$") =>
  `${n < 0 ? "-" : ""}${c}${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const Logo = () => (
  <svg viewBox="0 0 64 64" width="48" height="48">
    <defs>
      <linearGradient id="plg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="100%" stopColor="#7c3aed" />
      </linearGradient>
    </defs>
    <path d="M14 8 L14 56 M14 8 L42 8 L42 14 L20 14 L20 30 L38 30 L38 36 L20 36"
      stroke="url(#plg)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <g transform="translate(46,12)">
      <path d="M0 -6 L1.4 -1.4 L6 0 L1.4 1.4 L0 6 L-1.4 1.4 L-6 0 L-1.4 -1.4 Z" fill="#c084fc" />
    </g>
  </svg>
);

// Donut pie chart (win vs loss)
const Pie = ({ winPct }: { winPct: number }) => {
  const R = 110, C = 2 * Math.PI * R;
  const winLen = (winPct / 100) * C;
  return (
    <svg viewBox="0 0 260 260" width="220" height="220">
      <defs>
        <linearGradient id="pieWin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id="pieLoss" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5b21b6" />
          <stop offset="100%" stopColor="#3b0a73" />
        </linearGradient>
      </defs>
      <circle cx="130" cy="130" r={R} fill="url(#pieLoss)" />
      <circle
        cx="130" cy="130" r={R / 2}
        fill="transparent"
        stroke="url(#pieWin)" strokeWidth={R}
        strokeDasharray={`${winLen} ${C}`}
        transform="rotate(-90 130 130)"
      />
      <circle cx="130" cy="130" r={R} fill="none" stroke="#000" strokeWidth="1.5" opacity="0.5" />
    </svg>
  );
};

const StatIcon = ({ kind }: { kind: "win" | "trades" | "best" | "avg" }) => {
  const common = { width: 22, height: 22, fill: "none", stroke: "#fff", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (kind === "win") return (
    <svg viewBox="0 0 24 24" {...common}><circle cx="12" cy="12" r="9" /><path d="M12 3v9l5 3" /></svg>
  );
  if (kind === "trades") return (
    <svg viewBox="0 0 24 24" {...common}><line x1="8" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="20" y2="12" /><line x1="8" y1="18" x2="20" y2="18" /><circle cx="4" cy="6" r="1" fill="#fff" /><circle cx="4" cy="12" r="1" fill="#fff" /><circle cx="4" cy="18" r="1" fill="#fff" /></svg>
  );
  if (kind === "best") return (
    <svg viewBox="0 0 24 24" {...common}><polygon points="12,3 14.6,9.3 21.5,9.8 16.2,14.2 17.8,21 12,17.3 6.2,21 7.8,14.2 2.5,9.8 9.4,9.3" fill="#fff" stroke="none" /></svg>
  );
  return (
    <svg viewBox="0 0 24 24" {...common}><path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" /></svg>
  );
};

export const PerformanceCard = forwardRef<HTMLDivElement, Props>(({ data }, ref) => {
  const currency = data.currency ?? "$";
  const max = Math.max(1, ...data.bars.map((v) => Math.abs(v)));
  const bw = data.bars.length > 0 ? Math.min(28, 800 / Math.max(data.bars.length * 1.6, 6)) : 18;
  const gap = bw * 0.6;
  const chartW = data.bars.length * (bw + gap);
  const chartH = 220;

  return (
    <div
      ref={ref}
      id="perf-card"
      style={{
        width: 920,
        padding: 28,
        borderRadius: 28,
        color: "#fff",
        fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial",
        background: "radial-gradient(140% 90% at 50% 0%, #1a0b2e 0%, #09001F 55%, #050014 100%)",
        border: "1px solid rgba(168,85,247,0.18)",
        boxShadow: "0 40px 100px rgba(0,0,0,0.75)",
        position: "relative",
      }}
    >
      {/* Top: logo + Profit Distribution panel */}
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 18, alignItems: "stretch" }}>
        <div style={{ display: "flex", alignItems: "flex-start", paddingTop: 6 }}>
          <Logo />
        </div>
        <div style={{
          padding: 22, borderRadius: 22,
          background: "rgba(20,10,40,0.55)",
          border: "1px solid rgba(168,85,247,0.18)",
        }}>
          <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Profit Distribution</div>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 24, alignItems: "center" }}>
            <Pie winPct={data.winPct} />
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: "rgba(216,180,254,0.85)" }}>
                  <span style={{ width: 12, height: 12, borderRadius: 999, background: "linear-gradient(135deg,#c084fc,#7c3aed)" }} />
                  <span style={{ fontSize: 17 }}>Profitable Trades</span>
                </div>
                <div style={{ fontSize: 38, fontWeight: 700, color: "#c084fc", marginTop: 2 }}>{data.winPct.toFixed(1)}%</div>
              </div>
              <div style={{ height: 1, background: "rgba(168,85,247,0.2)" }} />
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: "rgba(216,180,254,0.85)" }}>
                  <span style={{ width: 12, height: 12, borderRadius: 999, background: "linear-gradient(135deg,#7c3aed,#3b0a73)" }} />
                  <span style={{ fontSize: 17 }}>Losing Trades</span>
                </div>
                <div style={{ fontSize: 38, fontWeight: 700, color: "#a855f7", marginTop: 2 }}>{data.lossPct.toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* P&L Overview */}
      <div style={{
        marginTop: 16, padding: 22, borderRadius: 22,
        background: "rgba(20,10,40,0.55)",
        border: "1px solid rgba(168,85,247,0.18)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontSize: 20, fontWeight: 600 }}>Profit &amp; Loss Overview</div>
          <div style={{
            padding: "8px 14px", borderRadius: 10, fontSize: 14, color: "#d8b4fe",
            border: "1px solid rgba(168,85,247,0.25)", background: "rgba(168,85,247,0.08)",
          }}>{data.rangeLabel || "All Time"}</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22, justifyContent: "center" }}>
            <div>
              <div style={{ color: "rgba(216,180,254,0.7)", fontSize: 15 }}>Total Profit</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: "#c084fc" }}>{fmt(data.totalProfit, currency)}</div>
            </div>
            <div style={{ height: 1, background: "rgba(168,85,247,0.18)" }} />
            <div>
              <div style={{ color: "rgba(216,180,254,0.7)", fontSize: 15 }}>Total Loss</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: "#a855f7" }}>{fmt(-Math.abs(data.totalLoss), currency)}</div>
            </div>
          </div>

          <div style={{ position: "relative", height: chartH + 30 }}>
            {/* gridlines */}
            {[1, 0.5, 0, -0.5, -1].map((p, i) => (
              <div key={i} style={{
                position: "absolute", left: 0, right: 0,
                top: ((1 - p) / 2) * chartH,
                borderTop: "1px dashed rgba(168,85,247,0.18)",
                color: "rgba(216,180,254,0.55)", fontSize: 11, paddingLeft: 2,
              }}>
                {p === 0 ? "0" : `${p > 0 ? "" : "-"}${(Math.abs(p) * max).toFixed(0)}`}
              </div>
            ))}
            <svg viewBox={`0 0 ${Math.max(chartW, 600)} ${chartH}`} preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: chartH }}>
              <defs>
                <linearGradient id="barUp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c084fc" />
                  <stop offset="100%" stopColor="#7c3aed" />
                </linearGradient>
                <linearGradient id="barDown" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6b21a8" />
                  <stop offset="100%" stopColor="#3b0a73" />
                </linearGradient>
              </defs>
              {data.bars.map((v, i) => {
                const h = (Math.abs(v) / max) * (chartH / 2 - 4);
                const x = i * (bw + gap) + 30;
                const y = v >= 0 ? chartH / 2 - h : chartH / 2;
                return <rect key={i} x={x} y={y} width={bw} height={h} rx={3} fill={v >= 0 ? "url(#barUp)" : "url(#barDown)"} />;
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom stats */}
      <div style={{
        marginTop: 16, padding: "16px 18px", borderRadius: 18,
        background: "rgba(20,10,40,0.55)",
        border: "1px solid rgba(168,85,247,0.18)",
        display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr",
      }}>
        {([
          { label: "Win Rate", value: `${data.winRate.toFixed(1)}%`, k: "win" },
          { label: "Total Trades", value: `${data.totalTrades}`, k: "trades" },
          { label: "Best Trade", value: fmt(data.bestTrade, currency), k: "best" },
          { label: "Avg. Trade", value: fmt(data.avgTrade, currency), k: "avg" },
        ] as const).map((s, i) => (
          <div key={s.label} style={{
            display: "flex", alignItems: "center", gap: 14, padding: "0 12px",
            borderLeft: i === 0 ? "none" : "1px solid rgba(168,85,247,0.18)",
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: "linear-gradient(135deg, #a855f7, #6b21a8)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <StatIcon kind={s.k} />
            </div>
            <div>
              <div style={{ fontSize: 13, color: "rgba(216,180,254,0.7)" }}>{s.label}</div>
              <div style={{ fontSize: 19, fontWeight: 700 }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

PerformanceCard.displayName = "PerformanceCard";
