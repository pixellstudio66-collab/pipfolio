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
}

interface Props {
  trade: TradeCardData;
}

/**
 * Premium glassmorphic Trade Card — rendered off-screen and converted to PNG.
 * Uses inline styles + safe color values (no oklch / no CSS variables) so html2canvas
 * can rasterize it reliably.
 */
export const TradeCard = forwardRef<HTMLDivElement, Props>(({ trade }, ref) => {
  const isProfit = trade.pnl >= 0;
  const accent = isProfit ? "#34d399" : "#f87171";
  const accentSoft = isProfit ? "rgba(52,211,153,0.18)" : "rgba(248,113,113,0.18)";
  const currency = trade.currency ?? "$";

  return (
    <div
      ref={ref}
      id="trade-card"
      style={{
        width: 480,
        padding: 28,
        borderRadius: 28,
        color: "#fff",
        fontFamily:
          "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial",
        background:
          "linear-gradient(135deg, rgba(10,10,20,0.96) 0%, rgba(20,22,45,0.94) 50%, rgba(15,15,30,0.96) 100%)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: `0 30px 80px rgba(0,0,0,0.55), 0 0 60px ${accentSoft}, inset 0 1px 0 rgba(255,255,255,0.08)`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* glow */}
      <div
        style={{
          position: "absolute",
          top: -80,
          right: -80,
          width: 220,
          height: 220,
          borderRadius: "50%",
          background: accentSoft,
          filter: "blur(60px)",
          pointerEvents: "none",
        }}
      />

      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 18,
          fontSize: 12,
          letterSpacing: 1.5,
          textTransform: "uppercase",
          color: "rgba(255,255,255,0.55)",
        }}
      >
        <span style={{ fontWeight: 600 }}>Lucerra Lab</span>
        <span>{trade.date}</span>
      </div>

      {/* Symbol + direction */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: 0.5 }}>
          {trade.symbol}
        </span>
        {trade.direction && (
          <span
            style={{
              padding: "3px 10px",
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              background: trade.direction.toLowerCase() === "long" ? "rgba(52,211,153,0.15)" : "rgba(248,113,113,0.15)",
              color: trade.direction.toLowerCase() === "long" ? "#34d399" : "#f87171",
              border: `1px solid ${trade.direction.toLowerCase() === "long" ? "rgba(52,211,153,0.4)" : "rgba(248,113,113,0.4)"}`,
            }}
          >
            {trade.direction}
          </span>
        )}
      </div>

      {/* P&L hero */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div
          style={{
            fontSize: 44,
            fontWeight: 800,
            color: accent,
            lineHeight: 1.1,
            textShadow: `0 0 30px ${accentSoft}`,
          }}
        >
          {isProfit ? "+" : ""}
          {currency}
          {trade.pnl.toFixed(2)}
        </div>
        <div style={{ marginTop: 4, fontSize: 16, color: "rgba(255,255,255,0.65)" }}>
          {isProfit ? "+" : ""}
          {trade.pnlPercent.toFixed(2)}%
        </div>
      </div>

      {/* Data grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 10,
          fontSize: 13,
          marginBottom: 18,
        }}
      >
        {[
          ["Entry", `${currency}${trade.entryPrice}`],
          ["Exit", `${currency}${trade.exitPrice}`],
          ["Size", `${trade.positionSize}`],
          ["R:R", trade.rr !== null ? trade.rr.toFixed(2) : "—"],
          ["Stop Loss", trade.stopLoss != null ? `${currency}${trade.stopLoss}` : "—"],
          ["Target", trade.target != null ? `${currency}${trade.target}` : "—"],
        ].map(([label, value]) => (
          <div
            key={label as string}
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.07)",
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span style={{ color: "rgba(255,255,255,0.5)" }}>{label}</span>
            <span style={{ fontWeight: 600 }}>{value}</span>
          </div>
        ))}
      </div>

      {/* Footer tags */}
      {(trade.strategy || trade.emotion || trade.grade) && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 8,
            paddingTop: 14,
            borderTop: "1px solid rgba(255,255,255,0.08)",
            fontSize: 11,
            color: "rgba(255,255,255,0.6)",
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          <span>{trade.strategy || "—"}</span>
          <span>{trade.emotion || "—"}</span>
          <span>{trade.grade ? `Grade ${trade.grade}` : "—"}</span>
        </div>
      )}
    </div>
  );
});

TradeCard.displayName = "TradeCard";
