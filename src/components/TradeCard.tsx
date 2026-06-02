import { forwardRef } from "react";

export interface TradeCardData {
  date: string;
  symbol: string;
  direction?: string | null;
  entryPrice: number;
  exitPrice: number;
  stopLoss?: number | null;
  target?: number | null;
  positionSize: number;
  pnl: number;
  pnlPercent: number;
  rr: number | null;
  strategy?: string | null;
  emotion?: string | null;
  grade?: string | null;
  currency?: string;
  username?: string | null;
  openTime?: string | null;
  closeTime?: string | null;
  balance?: number | null;
  equity?: number | null;
  margin?: number | null;
}

interface Props {
  trade: TradeCardData;
}

/**
 * Premium "Closed Trade" certificate card — purple plasmorphic theme.
 * Rendered off-screen and converted to PNG via html2canvas.
 * Inline styles + safe color values (no oklch / CSS vars) so html2canvas
 * can rasterize it reliably.
 */
export const TradeCard = forwardRef<HTMLDivElement, Props>(({ trade }, ref) => {
  const isProfit = trade.pnl >= 0;
  const accent = isProfit ? "#a855f7" : "#f87171";
  const accentGlow = isProfit ? "rgba(168,85,247,0.35)" : "rgba(248,113,113,0.30)";
  const currency = trade.currency ?? "$";
  const direction = (trade.direction ?? "long").toLowerCase();
  const directionLabel = direction === "short" ? "Sell" : "Buy";

  const fmtMoney = (n: number | null | undefined) =>
    n == null ? "—" : `${currency}${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Inline SVG candlestick decoration so html2canvas always renders it
  const Candles = () => (
    <svg
      viewBox="0 0 1100 600"
      preserveAspectRatio="none"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.55 }}
    >
      <defs>
        <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#6b21a8" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      {Array.from({ length: 26 }).map((_, i) => {
        const x = 30 + i * 40;
        const mid = 300 + Math.sin(i * 0.55) * 120 + (i > 16 ? -i * 6 : 0);
        const h = 60 + Math.abs(Math.cos(i * 0.7)) * 70;
        const wickTop = mid - h / 2 - 18;
        const wickBot = mid + h / 2 + 18;
        return (
          <g key={i}>
            <line x1={x + 9} y1={wickTop} x2={x + 9} y2={wickBot} stroke="url(#cg)" strokeWidth={1.5} />
            <rect x={x} y={mid - h / 2} width={18} height={h} rx={2} fill="url(#cg)" />
          </g>
        );
      })}
    </svg>
  );

  return (
    <div
      ref={ref}
      id="trade-card"
      style={{
        width: 720,
        padding: 40,
        borderRadius: 32,
        color: "#fff",
        fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial",
        background:
          "radial-gradient(120% 80% at 50% 0%, #2a1248 0%, #170a2e 40%, #0a0418 100%)",
        border: "1px solid rgba(168,85,247,0.25)",
        boxShadow: `0 40px 100px rgba(0,0,0,0.7), 0 0 80px ${accentGlow}, inset 0 1px 0 rgba(255,255,255,0.06)`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Candles />

      {/* Top bar: logo / Closed Trade pill / username */}
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        {/* Brand mark */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div
            style={{
              width: 44, height: 44, borderRadius: 10,
              border: "1.5px solid #a855f7",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 26, fontWeight: 700, color: "#c084fc",
              boxShadow: "0 0 20px rgba(168,85,247,0.4)",
              fontFamily: "Georgia, serif",
            }}
          >
            F
          </div>
          <span style={{ color: "#c084fc", fontSize: 18 }}>✦</span>
        </div>

        <div
          style={{
            padding: "8px 22px",
            borderRadius: 999,
            border: "1px solid rgba(168,85,247,0.5)",
            background: "rgba(168,85,247,0.12)",
            color: "#d8b4fe",
            fontSize: 14,
            fontWeight: 500,
            letterSpacing: 0.3,
          }}
        >
          Closed Trade
        </div>

        <div style={{ fontSize: 18, fontWeight: 500, color: "#fff", minWidth: 44, textAlign: "right" }}>
          {trade.username || "Trader"}
        </div>
      </div>

      {/* P&L hero */}
      <div style={{ position: "relative", textAlign: "center", marginTop: 22, marginBottom: 20 }}>
        <div style={{ fontSize: 18, letterSpacing: 4, color: "rgba(216,180,254,0.75)", fontWeight: 500 }}>
          {isProfit ? "PROFIT" : "LOSS"}
        </div>
        <div
          style={{
            fontSize: 76,
            fontWeight: 800,
            color: "#fff",
            lineHeight: 1.05,
            marginTop: 6,
            letterSpacing: -2,
            textShadow: `0 0 40px ${accentGlow}`,
          }}
        >
          {isProfit ? "" : "-"}
          {currency}
          {Math.abs(trade.pnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>

        {/* Chips */}
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 18 }}>
          <span
            style={{
              padding: "10px 28px", borderRadius: 999, fontSize: 15, fontWeight: 600,
              background: direction === "short" ? "rgba(248,113,113,0.9)" : "#7c3aed",
              color: "#fff",
              boxShadow: `0 6px 24px ${accentGlow}`,
            }}
          >
            {directionLabel}
          </span>
          <span
            style={{
              padding: "10px 24px", borderRadius: 999, fontSize: 15, fontWeight: 500,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(168,85,247,0.25)",
              color: "#e9d5ff",
            }}
          >
            {trade.positionSize} lots
          </span>
          <span
            style={{
              padding: "10px 24px", borderRadius: 999, fontSize: 15, fontWeight: 600,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(168,85,247,0.25)",
              color: "#fff",
            }}
          >
            {trade.symbol}
          </span>
        </div>
      </div>

      {/* Open / arrow / Close */}
      <div
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: 16,
          marginTop: 28,
          marginBottom: 28,
        }}
      >
        <div style={{ textAlign: "left" }}>
          <div style={{ color: "rgba(216,180,254,0.7)", fontSize: 14, marginBottom: 6 }}>Open price:</div>
          <div style={{ fontSize: 30, fontWeight: 700 }}>{currency}{trade.entryPrice}</div>
          <div style={{ fontSize: 13, color: "rgba(216,180,254,0.55)", marginTop: 4 }}>
            {trade.openTime || trade.date}
          </div>
        </div>
        <div style={{ color: "rgba(216,180,254,0.6)", fontSize: 28 }}>→</div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: "rgba(216,180,254,0.7)", fontSize: 14, marginBottom: 6 }}>Close price:</div>
          <div style={{ fontSize: 30, fontWeight: 700 }}>{currency}{trade.exitPrice}</div>
          <div style={{ fontSize: 13, color: "rgba(216,180,254,0.55)", marginTop: 4 }}>
            {trade.closeTime || trade.date}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 0,
          padding: "18px 20px",
          borderRadius: 18,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(168,85,247,0.18)",
        }}
      >
        {[
          { label: "Balance", value: fmtMoney(trade.balance), icon: "💼" },
          { label: "Equity", value: fmtMoney(trade.equity ?? (trade.balance != null ? trade.balance + trade.pnl : null)), icon: "📊" },
          { label: "Margin", value: fmtMoney(trade.margin), icon: "⏱" },
        ].map((s, idx) => (
          <div
            key={s.label}
            style={{
              display: "flex", alignItems: "center", gap: 14, padding: "0 8px",
              borderLeft: idx === 0 ? "none" : "1px solid rgba(168,85,247,0.18)",
            }}
          >
            <div
              style={{
                width: 46, height: 46, borderRadius: 12,
                background: "linear-gradient(135deg, #a855f7, #6b21a8)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 22,
              }}
            >
              {s.icon}
            </div>
            <div>
              <div style={{ fontSize: 13, color: "rgba(216,180,254,0.7)" }}>{s.label}</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

TradeCard.displayName = "TradeCard";
