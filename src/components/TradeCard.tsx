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

const fmtMoney = (n: number | null | undefined, currency = "$") =>
  n == null || isNaN(Number(n))
    ? "—"
    : `${currency}${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Inline SVG icons (html2canvas-safe — no emojis, no external fonts)
const WalletIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h16v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7" />
    <circle cx="17" cy="13" r="1.2" fill="#fff" stroke="none" />
  </svg>
);
const BarsIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
    <line x1="6" y1="20" x2="6" y2="12" />
    <line x1="12" y1="20" x2="12" y2="6" />
    <line x1="18" y1="20" x2="18" y2="14" />
  </svg>
);
const GaugeIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 12 L16 8" />
    <circle cx="12" cy="12" r="1.2" fill="#fff" stroke="none" />
  </svg>
);

// Logo: stylized "F" with sparkle, matching reference
const Logo = () => (
  <svg viewBox="0 0 64 64" width="56" height="56">
    <defs>
      <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="100%" stopColor="#7c3aed" />
      </linearGradient>
    </defs>
    <path d="M14 8 L14 56 M14 8 L42 8 L42 14 L20 14 L20 30 L38 30 L38 36 L20 36"
      stroke="url(#lg)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <g transform="translate(46,12)">
      <path d="M0 -6 L1.4 -1.4 L6 0 L1.4 1.4 L0 6 L-1.4 1.4 L-6 0 L-1.4 -1.4 Z" fill="#c084fc" />
    </g>
  </svg>
);

// Subtle candlestick background — fades from edges toward center
const Candles = () => (
  <svg
    viewBox="0 0 1200 700"
    preserveAspectRatio="none"
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.35, pointerEvents: "none" }}
  >
    <defs>
      <linearGradient id="cgL" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#a855f7" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="cgR" x1="1" y1="0" x2="0" y2="0">
        <stop offset="0%" stopColor="#a855f7" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
      </linearGradient>
      <mask id="leftMask">
        <rect width="1200" height="700" fill="url(#cgL)" />
      </mask>
      <mask id="rightMask">
        <rect width="1200" height="700" fill="url(#cgR)" />
      </mask>
    </defs>
    {/* Left side candles */}
    <g mask="url(#leftMask)">
      {Array.from({ length: 14 }).map((_, i) => {
        const x = 20 + i * 40;
        const mid = 360 - Math.sin(i * 0.5) * 80 - i * 8;
        const h = 50 + Math.abs(Math.cos(i * 0.8)) * 80;
        return (
          <g key={`l${i}`} fill="#a855f7">
            <line x1={x + 8} y1={mid - h / 2 - 14} x2={x + 8} y2={mid + h / 2 + 14} stroke="#a855f7" strokeWidth={1.5} />
            <rect x={x} y={mid - h / 2} width={16} height={h} rx={2} />
          </g>
        );
      })}
    </g>
    {/* Right side candles */}
    <g mask="url(#rightMask)">
      {Array.from({ length: 14 }).map((_, i) => {
        const x = 1180 - i * 40;
        const mid = 320 - Math.cos(i * 0.45) * 90 - i * 10;
        const h = 50 + Math.abs(Math.sin(i * 0.7)) * 80;
        return (
          <g key={`r${i}`} fill="#a855f7">
            <line x1={x + 8} y1={mid - h / 2 - 14} x2={x + 8} y2={mid + h / 2 + 14} stroke="#a855f7" strokeWidth={1.5} />
            <rect x={x} y={mid - h / 2} width={16} height={h} rx={2} />
          </g>
        );
      })}
    </g>
  </svg>
);

export const TradeCard = forwardRef<HTMLDivElement, Props>(({ trade }, ref) => {
  const isProfit = trade.pnl >= 0;
  const currency = trade.currency ?? "$";
  const direction = (trade.direction ?? "long").toLowerCase();
  const directionLabel = direction === "short" || direction === "sell" ? "Sell" : "Buy";
  const dirActive = direction === "short" || direction === "sell" ? "#ef4444" : "#7c3aed";

  return (
    <div
      ref={ref}
      id="trade-card"
      style={{
        width: 780,
        padding: "32px 40px 32px 40px",
        borderRadius: 28,
        color: "#fff",
        fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial",
        background:
          "radial-gradient(140% 90% at 50% 0%, #1a0b2e 0%, #0a0418 55%, #050208 100%)",
        border: "1px solid rgba(168,85,247,0.18)",
        boxShadow: "0 40px 100px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.04)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Candles />

      {/* Top row: logo | Closed Trade pill | username */}
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", marginBottom: 4 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <Logo />
        </div>
        <div
          style={{
            padding: "10px 28px",
            borderRadius: 999,
            border: "1px solid rgba(168,85,247,0.55)",
            background: "rgba(168,85,247,0.08)",
            color: "#d8b4fe",
            fontSize: 15,
            fontWeight: 500,
            whiteSpace: "nowrap",
          }}
        >
          Closed Trade
        </div>
        <div style={{ fontSize: 20, fontWeight: 500, color: "#fff", textAlign: "right" }}>
          {trade.username || "Trader"}
        </div>
      </div>

      {/* Hero: label + huge amount */}
      <div style={{ position: "relative", textAlign: "center", marginTop: 18 }}>
        <div style={{ fontSize: 22, letterSpacing: 3, color: "rgba(216,180,254,0.75)", fontWeight: 500 }}>
          {isProfit ? "PROFIT" : "LOSS"}
        </div>
        <div
          style={{
            fontSize: 92,
            fontWeight: 800,
            color: "#fff",
            lineHeight: 1,
            marginTop: 4,
            letterSpacing: -3,
          }}
        >
          {isProfit ? "" : "-"}
          {currency}
          {Math.abs(trade.pnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>

        {/* Chips */}
        <div style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 22 }}>
          <span
            style={{
              padding: "11px 34px", borderRadius: 999, fontSize: 16, fontWeight: 600,
              background: dirActive, color: "#fff",
            }}
          >
            {directionLabel}
          </span>
          <span
            style={{
              padding: "11px 26px", borderRadius: 999, fontSize: 16, fontWeight: 500,
              background: "rgba(20,10,40,0.6)",
              border: "1px solid rgba(168,85,247,0.25)",
              color: "#e9d5ff",
            }}
          >
            {trade.positionSize} lots
          </span>
          <span
            style={{
              padding: "11px 26px", borderRadius: 999, fontSize: 16, fontWeight: 600,
              background: "rgba(20,10,40,0.6)",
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
          marginTop: 38,
          marginBottom: 28,
        }}
      >
        <div style={{ textAlign: "left" }}>
          <div style={{ color: "rgba(216,180,254,0.7)", fontSize: 15, marginBottom: 4 }}>Open price:</div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{currency}{trade.entryPrice}</div>
          <div style={{ fontSize: 13, color: "rgba(216,180,254,0.55)", marginTop: 6 }}>
            {trade.openTime || trade.date}
          </div>
        </div>
        <svg viewBox="0 0 60 24" width="80" height="24" fill="none" stroke="rgba(216,180,254,0.6)" strokeWidth="1.5" strokeLinecap="round">
          <line x1="4" y1="12" x2="52" y2="12" />
          <polyline points="46,6 54,12 46,18" />
        </svg>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: "rgba(216,180,254,0.7)", fontSize: 15, marginBottom: 4 }}>Close price:</div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{currency}{trade.exitPrice}</div>
          <div style={{ fontSize: 13, color: "rgba(216,180,254,0.55)", marginTop: 6 }}>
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
          padding: "16px 22px",
          borderRadius: 18,
          background: "rgba(255,255,255,0.025)",
          border: "1px solid rgba(168,85,247,0.18)",
        }}
      >
        {[
          { label: "Balance", value: fmtMoney(trade.balance, currency), Icon: WalletIcon },
          { label: "Equity", value: fmtMoney(trade.equity, currency), Icon: BarsIcon },
          { label: "Margin", value: fmtMoney(trade.margin, currency), Icon: GaugeIcon },
        ].map(({ label, value, Icon }, idx) => (
          <div
            key={label}
            style={{
              display: "flex", alignItems: "center", gap: 14, padding: "0 10px",
              borderLeft: idx === 0 ? "none" : "1px solid rgba(168,85,247,0.18)",
            }}
          >
            <div
              style={{
                width: 46, height: 46, borderRadius: 12,
                background: "linear-gradient(135deg, #a855f7, #6b21a8)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icon />
            </div>
            <div>
              <div style={{ fontSize: 14, color: "rgba(216,180,254,0.7)" }}>{label}</div>
              <div style={{ fontSize: 19, fontWeight: 700 }}>{value}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

TradeCard.displayName = "TradeCard";
