import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import pipfolioLogo from "@/assets/pipfolio-logo.png";

export interface TradeCardData {
  date: string;
  resourceId?: string;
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

interface Props { trade: TradeCardData; shareLink?: string | null; }
const price = (value: number) => Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: 5 }) : "—";

export const TradeCard = forwardRef<HTMLDivElement, Props>(({ trade, shareLink }, ref) => {
  const profit = trade.pnl >= 0;
  const amount = `${profit ? "+" : "−"}${trade.currency ?? "$"}${Math.abs(trade.pnl).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const direction = /short|sell/i.test(trade.direction ?? "") ? "SHORT" : "LONG";
  return (
    <div ref={ref} className="trade-result-art" data-outcome={profit ? "profit" : "loss"}>
      <div className="trade-result-grain" aria-hidden />
      <header className="trade-result-header">
        <div className="trade-result-brand"><img src={pipfolioLogo} alt="Pipfolio logo" /><span>Pipfolio</span></div>
        <span className="trade-result-status">TRADE RESULT</span>
      </header>
      <div className="trade-result-identity"><span>{trade.username || "Trader"}</span><span>{trade.date}</span></div>
      <section className="trade-result-main">
        <div className="trade-result-market"><h2>{trade.symbol}</h2><span>{direction}</span></div>
        <p className="trade-result-label">{profit ? "NET PROFIT" : "NET LOSS"}</p>
        <div className="trade-result-amount" data-length={amount.length > 14 ? "long" : "normal"}>{amount}</div>
        <p className="trade-result-caption">Real trades. Your story.</p>
      </section>
      <div className="trade-result-stats">
        {[["ENTRY PRICE", price(trade.entryPrice)], ["EXIT PRICE", price(trade.exitPrice)], ["POSITION SIZE", `${price(trade.positionSize)} lots`]].map(([label, value]) => (
          <div key={label}><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>
      <footer className="trade-result-footer">
        <div><strong>Pipfolio</strong><span>{shareLink ? "View this trade" : "pipfolio.lovable.app"}</span></div>
        {shareLink && <div className="trade-result-qr"><QRCodeSVG value={shareLink} size={92} marginSize={2} /></div>}
      </footer>
    </div>
  );
});
TradeCard.displayName = "TradeCard";
