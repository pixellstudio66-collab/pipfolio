import { forwardRef, type ReactNode } from "react";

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
  freeMargin?: number | null;
  notes?: string | null;
  reason?: string | null;
  mistakes?: string[] | null;
  lesson?: string | null;
}

interface Props {
  trade: TradeCardData;
}

const fmtMoney = (n: number | null | undefined, currency = "$") =>
  n == null || !Number.isFinite(Number(n))
    ? "—"
    : `${currency}${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtPrice = (n: number, currency = "$") =>
  `${currency}${Number(n).toLocaleString(undefined, { maximumFractionDigits: 5 })}`;

const WalletIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h16v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7" />
    <circle cx="17" cy="13" r="1.2" fill="white" stroke="none" />
  </svg>
);

const BarsIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round">
    <line x1="6" y1="20" x2="6" y2="13" />
    <line x1="12" y1="20" x2="12" y2="8" />
    <line x1="18" y1="20" x2="18" y2="5" />
  </svg>
);

const GaugeIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="8" />
    <path d="M12 12 L16 8" />
    <circle cx="12" cy="12" r="1.2" fill="white" stroke="none" />
  </svg>
);

const Logo = () => (
  <svg viewBox="0 0 72 72" width="78" height="78" style={{ filter: "drop-shadow(0 0 18px rgba(168,85,247,0.85))" }}>
    <defs>
      <linearGradient id="tradeLogoGradient" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f0abfc" />
        <stop offset="45%" stopColor="#a855f7" />
        <stop offset="100%" stopColor="#6d28d9" />
      </linearGradient>
    </defs>
    <path d="M13 10 L13 60 M13 10 L47 10 L47 18 L21 18 L21 32 L43 32 L43 40 L21 40" stroke="url(#tradeLogoGradient)" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M20 16 L42 16 M20 24 L36 24 M20 38 L40 38" stroke="#c084fc" strokeWidth="1.5" opacity="0.55" />
    <path d="M56 11 L58.7 18.3 L66 21 L58.7 23.7 L56 31 L53.3 23.7 L46 21 L53.3 18.3 Z" fill="#c084fc" />
  </svg>
);

const TradePath = ({ direction }: { direction: string }) => {
  const isSell = direction === "short" || direction === "sell";
  const points = isSell
    ? [
        [10, 86], [70, 68], [128, 78], [190, 52], [252, 62], [314, 36], [378, 44], [442, 24], [510, 32], [590, 12],
      ]
    : [
        [10, 74], [76, 48], [136, 59], [198, 35], [260, 47], [322, 27], [388, 35], [454, 18], [520, 26], [590, 8],
      ];
  const candleYs = points.map((p) => p[1]);
  const path = points.map(([x, y], i) => `${i === 0 ? "M" : "C"} ${i === 0 ? `${x} ${y}` : `${x - 28} ${y + (isSell ? -12 : 12)}, ${x - 12} ${y + (isSell ? 12 : -12)}, ${x} ${y}`}`).join(" ");
  return (
    <svg viewBox="0 0 600 110" preserveAspectRatio="none" style={{ position: "absolute", left: -14, right: -14, top: 210, width: "calc(100% + 28px)", height: 210, opacity: 0.72, pointerEvents: "none" }}>
      <defs>
        <linearGradient id="tradePathStroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.12" />
          <stop offset="38%" stopColor="#c084fc" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0.35" />
        </linearGradient>
        <filter id="pathGlow" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <path d={path} fill="none" stroke="url(#tradePathStroke)" strokeWidth="2.2" filter="url(#pathGlow)" />
      {points.map(([x, y], i) => {
        const pullback = i % 2 === 0;
        const bodyH = 11 + (i % 3) * 4;
        const cy = y + (pullback ? 8 : -4);
        return (
          <g key={i} opacity={i < 2 || i > points.length - 3 ? 0.5 : 0.95}>
            <line x1={x} x2={x} y1={cy - bodyH - 11} y2={cy + bodyH + 11} stroke="#c026d3" strokeWidth="1.1" />
            <rect x={x - 4.5} y={cy - bodyH / 2} width="9" height={bodyH} rx="1.5" fill={pullback ? "rgba(88,28,135,0.75)" : "rgba(168,85,247,0.92)"} stroke="#d946ef" strokeWidth="0.9" />
          </g>
        );
      })}
      <circle cx={points[1][0]} cy={candleYs[1]} r="5" fill="#f0abfc" filter="url(#pathGlow)" />
      <circle cx={points[points.length - 2][0]} cy={candleYs[candleYs.length - 2]} r="5" fill="#f0abfc" filter="url(#pathGlow)" />
      <text x={points[1][0] + 10} y={candleYs[1] - 8} fill="#e9d5ff" fontSize="11" opacity="0.74">ENTRY</text>
      <text x={points[points.length - 2][0] - 44} y={candleYs[candleYs.length - 2] - 10} fill="#e9d5ff" fontSize="11" opacity="0.74">EXIT</text>
    </svg>
  );
};

const Stat = ({ label, value, Icon, divider }: { label: string; value: string; Icon: () => ReactNode; divider?: boolean }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "0 22px", borderLeft: divider ? "1px solid rgba(255,255,255,0.08)" : "none" }}>
    <div style={{ width: 52, height: 52, borderRadius: 13, background: "linear-gradient(145deg, #b94cff 0%, #5b14c8 72%)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 22px rgba(168,85,247,0.38), inset 0 1px 10px rgba(255,255,255,0.18)", flexShrink: 0 }}>
      <Icon />
    </div>
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 19, color: "rgba(226,214,255,0.72)", fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: 24, color: "#fff", fontWeight: 700, lineHeight: 1.15, whiteSpace: "nowrap" }}>{value}</div>
    </div>
  </div>
);

const scoreFromGrade = (grade?: string | null, fallback = 8) => {
  const g = (grade || "").toUpperCase();
  if (g.includes("A")) return 9;
  if (g.includes("B")) return 8;
  if (g.includes("C")) return 7;
  if (g.includes("D")) return 6;
  return fallback;
};

const AIAnalysisCard = ({ trade, currency }: { trade: TradeCardData; currency: string }) => {
  const setupScore = Math.min(10, scoreFromGrade(trade.grade, trade.rr && trade.rr >= 2 ? 8.5 : 7.5));
  const executionScore = trade.pnl >= 0 ? 9 : 7;
  const riskScore = trade.stopLoss ? 8 : 6.5;
  const psychologyScore = trade.emotion && /fear|greed|fomo|revenge/i.test(trade.emotion) ? 6.5 : 8;
  const mistakes = trade.mistakes?.length ? trade.mistakes : trade.pnl < 0 ? ["Review entry timing and confirmation quality"] : ["Entered slightly early"];
  const strengths = trade.pnl >= 0 ? ["Followed the directional plan", "Managed risk correctly"] : ["Logged the trade honestly", "Captured data for improvement"];
  const lesson = trade.lesson || trade.notes || (trade.pnl >= 0 ? "Wait for candle close confirmation before scaling confidence." : "Reduce execution speed and wait for clearer invalidation.");
  const nextFocus = trade.pnl >= 0 ? "Improve patience around entry timing." : "Protect downside first, then look for continuation.";
  const rows = [
    ["Setup Quality", setupScore],
    ["Execution Score", executionScore],
    ["Risk Management", riskScore],
    ["Psychology Score", psychologyScore],
  ];

  return (
    <div style={{ marginTop: 22, borderRadius: 24, padding: "24px 28px", background: "linear-gradient(135deg, rgba(35,10,66,0.92), rgba(7,2,18,0.96))", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 0 40px rgba(168,85,247,0.25), inset 0 0 20px rgba(168,85,247,0.15)", backdropFilter: "blur(20px)", color: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>AI Trade Analysis</div>
          <div style={{ fontSize: 14, color: "rgba(226,214,255,0.62)", marginTop: 4 }}>{trade.symbol} · {fmtMoney(trade.pnl, currency)} result</div>
        </div>
        <div style={{ padding: "9px 18px", borderRadius: 999, color: "#e9d5ff", background: "rgba(168,85,247,0.14)", border: "1px solid rgba(168,85,247,0.32)", fontWeight: 700 }}>Journal Intelligence</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
        {rows.map(([label, value]) => (
          <div key={label as string} style={{ padding: "14px", borderRadius: 16, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div style={{ fontSize: 13, color: "rgba(226,214,255,0.62)", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: "#c084fc" }}>{Number(value).toFixed(1)}<span style={{ fontSize: 16, color: "#fff" }}>/10</span></div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: "#e9d5ff" }}>Mistakes</div>
          {mistakes.map((m) => <div key={m} style={{ fontSize: 15, color: "rgba(255,255,255,0.82)", marginBottom: 5 }}>- {m}</div>)}
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: "#e9d5ff" }}>Strengths</div>
          {strengths.map((s) => <div key={s} style={{ fontSize: 15, color: "rgba(255,255,255,0.82)", marginBottom: 5 }}>- {s}</div>)}
        </div>
        <div style={{ paddingTop: 4 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6, color: "#e9d5ff" }}>Lesson</div>
          <div style={{ fontSize: 15, color: "rgba(255,255,255,0.82)" }}>{lesson}</div>
        </div>
        <div style={{ paddingTop: 4 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6, color: "#e9d5ff" }}>Next Focus</div>
          <div style={{ fontSize: 15, color: "rgba(255,255,255,0.82)" }}>{nextFocus}</div>
        </div>
      </div>
    </div>
  );
};

export const TradeCard = forwardRef<HTMLDivElement, Props>(({ trade }, ref) => {
  const isProfit = trade.pnl >= 0;
  const currency = trade.currency ?? "$";
  const direction = (trade.direction ?? "long").toLowerCase();
  const directionLabel = direction === "short" || direction === "sell" ? "Sell" : "Buy";
  const directionColor = directionLabel === "Sell" ? "#ef4444" : "#7c3aed";
  const pnlText = `${isProfit ? "" : "-"}${fmtMoney(Math.abs(trade.pnl), currency)}`;
  const pnlFont = Math.max(58, Math.min(104, 780 / Math.max(8, pnlText.length * 0.58)));
  const equity = trade.equity ?? (trade.balance != null ? trade.balance + trade.pnl : null);
  const freeMargin = trade.freeMargin ?? (equity != null && trade.margin != null ? equity - trade.margin : null);

  return (
    <div ref={ref} id="trade-card" style={{ width: 1080, fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial", color: "#fff" }}>
      <div style={{ borderRadius: 34, padding: "38px 56px 40px", minHeight: 780, background: "radial-gradient(90% 70% at 50% 0%, rgba(73,18,125,0.54) 0%, rgba(14,2,35,0.98) 52%, #04010d 100%)", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 0 40px rgba(168,85,247,0.25), 0 48px 120px rgba(0,0,0,0.82), inset 0 0 20px rgba(168,85,247,0.15), inset 0 1px 0 rgba(255,255,255,0.09)", backdropFilter: "blur(20px)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(55% 40% at 82% 8%, rgba(168,85,247,0.18), transparent 68%), radial-gradient(50% 45% at 18% 75%, rgba(109,40,217,0.16), transparent 70%)", pointerEvents: "none" }} />
        <TradePath direction={direction} />

        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "start" }}>
          <Logo />
          <div style={{ marginTop: 20, padding: "13px 36px", borderRadius: 999, border: "1px solid rgba(168,85,247,0.45)", background: "rgba(168,85,247,0.12)", boxShadow: "inset 0 0 16px rgba(168,85,247,0.14)", color: "#d8b4fe", fontSize: 23, fontWeight: 700 }}>Closed Trade</div>
          <div style={{ textAlign: "right", fontSize: 26, fontWeight: 800, paddingTop: 26 }}>{trade.username || "Trader"}</div>
        </div>

        <div style={{ position: "relative", textAlign: "center", marginTop: 66 }}>
          <div style={{ fontSize: 35, color: "rgba(226,214,255,0.75)", fontWeight: 800, letterSpacing: 1 }}>{isProfit ? "PROFIT" : "LOSS"}</div>
          <div style={{ width: "75%", maxWidth: "75%", margin: "10px auto 0", overflow: "hidden", textOverflow: "clip", whiteSpace: "nowrap", fontSize: `clamp(56px, ${pnlFont}px, 104px)`, fontWeight: 900, lineHeight: 0.96, letterSpacing: 0, color: "#fff", textShadow: "0 10px 28px rgba(255,255,255,0.16)" }}>{pnlText}</div>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 26, marginTop: 30 }}>
            <span style={{ minWidth: 110, padding: "15px 34px", borderRadius: 999, background: directionColor, color: "#fff", fontSize: 24, fontWeight: 800, boxShadow: "0 0 28px rgba(124,58,237,0.42)" }}>{directionLabel}</span>
            <span style={{ minWidth: 150, padding: "15px 34px", borderRadius: 999, background: "rgba(11,3,32,0.72)", border: "1px solid rgba(168,85,247,0.22)", color: "#fff", fontSize: 23, fontWeight: 700 }}>{trade.positionSize} lots</span>
            <span style={{ minWidth: 150, padding: "15px 34px", borderRadius: 999, background: "rgba(11,3,32,0.72)", border: "1px solid rgba(168,85,247,0.22)", color: "#fff", fontSize: 23, fontWeight: 800 }}>{trade.symbol}</span>
          </div>
        </div>

        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr 120px 1fr", alignItems: "center", gap: 26, marginTop: 70, padding: "0 90px" }}>
          <div style={{ textAlign: "left" }}>
            <div style={{ color: "rgba(226,214,255,0.72)", fontSize: 23, fontWeight: 600, marginBottom: 12 }}>Open price:</div>
            <div style={{ fontSize: 32, fontWeight: 800 }}>{fmtPrice(trade.entryPrice, currency)}</div>
            <div style={{ fontSize: 21, color: "rgba(226,214,255,0.56)", marginTop: 10 }}>{trade.openTime || trade.date}</div>
          </div>
          <svg viewBox="0 0 100 28" width="100" height="28" fill="none" stroke="rgba(226,214,255,0.48)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="8" y1="14" x2="86" y2="14" />
            <polyline points="74,4 88,14 74,24" />
          </svg>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "rgba(226,214,255,0.72)", fontSize: 23, fontWeight: 600, marginBottom: 12 }}>Close price:</div>
            <div style={{ fontSize: 32, fontWeight: 800 }}>{fmtPrice(trade.exitPrice, currency)}</div>
            <div style={{ fontSize: 21, color: "rgba(226,214,255,0.56)", marginTop: 10 }}>{trade.closeTime || trade.date}</div>
          </div>
        </div>

        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", alignItems: "center", margin: "56px 26px 0", padding: "24px 20px", borderRadius: 24, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "inset 0 0 20px rgba(168,85,247,0.12), 0 0 26px rgba(168,85,247,0.13)", backdropFilter: "blur(20px)" }}>
          <Stat label="Balance" value={fmtMoney(trade.balance, currency)} Icon={WalletIcon} />
          <Stat label="Equity" value={fmtMoney(equity, currency)} Icon={BarsIcon} divider />
          <Stat label="Margin" value={fmtMoney(trade.margin ?? freeMargin, currency)} Icon={GaugeIcon} divider />
        </div>
      </div>
      <AIAnalysisCard trade={trade} currency={currency} />
    </div>
  );
});

TradeCard.displayName = "TradeCard";