import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Share2, Download, Film } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTrades } from "@/hooks/useTrades";
import { useAuth } from "@/hooks/useAuth";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";
import { TradeCard, type TradeCardData } from "@/components/TradeCard";
import { TradeShareDialog } from "@/components/TradeShareDialog";
import { TradeDoctorCard } from "@/components/ai/TradeDoctorCard";
import { TradeResultCard } from "@/components/sharing/TradeResultCard";

const TradeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { trades, isLoading } = useTrades();
  const { user } = useAuth();
  const { settings } = useRiskSettings();
  const [shareOpen, setShareOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  const trade = trades.find((t) => t.id === id);

  const cardData = useMemo<TradeCardData | null>(() => {
    if (!trade) return null;
    const m = calculateTradeMetrics(trade);
    const username =
      (user?.user_metadata as any)?.full_name ||
      (user?.user_metadata as any)?.username ||
      user?.email?.split("@")[0] ||
      "Trader";
    const balance = settings?.account_balance ?? null;
    return {
      date: trade.entry_date,
      symbol: trade.instrument,
      direction: trade.position_type,
      entryPrice: Number(trade.entry_price),
      exitPrice: Number(trade.exit_price ?? trade.entry_price),
      stopLoss: trade.stop_loss,
      target: trade.target,
      positionSize: Number(trade.position_size),
      pnl: m.pnlNet,
      pnlPercent: m.percentGain,
      rr: m.riskReward,
      strategy: trade.strategy_tag,
      emotion: trade.emotion_tag,
      grade: trade.trade_grade,
      currency: "$",
      username,
      openTime: trade.entry_time ?? trade.entry_date,
      closeTime: trade.exit_time ?? trade.exit_date ?? null,
      balance,
      equity: balance != null ? balance + m.pnlNet : null,
      margin: null,
      freeMargin: null,
      notes: trade.notes,
      reason: trade.reason,
      mistakes: null,
      lesson: null,
    };
  }, [trade, user, settings]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading trade…
      </div>
    );
  }

  if (!trade || !cardData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Trade not found</h1>
        <p className="text-muted-foreground">This trade may have been deleted or never existed.</p>
        <Link to="/journal">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Journal
          </Button>
        </Link>
      </div>
    );
  }

  const m = calculateTradeMetrics(trade);
  const profitable = m.pnlNet >= 0;

  return (
    <div className="min-h-screen px-4 sm:px-6 py-6 sm:py-10 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
              {trade.instrument}{" "}
              <span className={`ml-2 text-base font-semibold ${profitable ? "text-success" : "text-destructive"}`}>
                {profitable ? "+" : ""}${m.pnlNet.toFixed(2)}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {trade.position_type?.toUpperCase()} · {new Date(trade.entry_date).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to={`/replay/${trade.id}`}>
            <Button variant="outline" size="sm" className="border-[#A855F7]/40 text-[#C4B5FD] hover:bg-[#A855F7]/10">
              <Film className="w-4 h-4 mr-2" /> Replay
            </Button>
          </Link>
          <Link to={`/journal/edit/${trade.id}`}>
            <Button variant="outline" size="sm">
              <Pencil className="w-4 h-4 mr-2" /> Edit
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => setCardOpen(true)}>
            <Download className="w-4 h-4 mr-2" /> Share Card
          </Button>
          <TradeResultCard trade={trade} open={cardOpen} onOpenChange={setCardOpen} username={(user?.user_metadata as any)?.full_name || user?.email?.split("@")[0] || "Trader"} />
          <Button size="sm" onClick={() => setShareOpen(true)}>
            <Share2 className="w-4 h-4 mr-2" /> Certificate
          </Button>
        </div>
      </div>

      {/* Key stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Entry", value: `$${Number(trade.entry_price).toFixed(4)}` },
          { label: "Exit", value: trade.exit_price ? `$${Number(trade.exit_price).toFixed(4)}` : "—" },
          { label: "Lots", value: Number(trade.position_size).toFixed(2) },
          { label: "R:R", value: m.riskReward ? m.riskReward.toFixed(2) : "—" },
          { label: "Stop Loss", value: trade.stop_loss ? `$${Number(trade.stop_loss).toFixed(4)}` : "—" },
          { label: "Target", value: trade.target ? `$${Number(trade.target).toFixed(4)}` : "—" },
          { label: "Strategy", value: trade.strategy_tag || "—" },
          { label: "Grade", value: trade.trade_grade || "—" },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
            <p className="text-base font-semibold truncate">{s.value}</p>
          </Card>
        ))}
      </div>

      {/* AI Trade Doctor */}
      <div className="mb-6">
        <TradeDoctorCard tradeId={trade.id} />
      </div>



      {/* Notes / reason */}
      {(trade.notes || trade.reason) && (
        <div className="grid md:grid-cols-2 gap-3 mb-6">
          {trade.reason && (
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Reason</p>
              <p className="text-sm whitespace-pre-wrap">{trade.reason}</p>
            </Card>
          )}
          {trade.notes && (
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Notes</p>
              <p className="text-sm whitespace-pre-wrap">{trade.notes}</p>
            </Card>
          )}
        </div>
      )}

      {/* Certificate preview */}
      <Card className="p-3 sm:p-5 overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Trade Certificate</h2>
          <Button size="sm" variant="outline" onClick={() => setShareOpen(true)}>
            <Download className="w-4 h-4 mr-2" /> Export
          </Button>
        </div>
        <div className="tc-wrap w-full overflow-hidden rounded-lg">
          <div className="tc-inner origin-top-left" style={{ width: 1080 }}>
            <TradeCard trade={cardData} />
          </div>
          <style>{`
            .tc-wrap { --tc-scale: 1; height: calc(880px * var(--tc-scale)); }
            .tc-inner { transform: scale(var(--tc-scale)); transform-origin: top left; }
            @media (max-width: 1120px) { .tc-wrap { --tc-scale: 0.85; } }
            @media (max-width: 960px)  { .tc-wrap { --tc-scale: 0.72; } }
            @media (max-width: 780px)  { .tc-wrap { --tc-scale: 0.58; } }
            @media (max-width: 620px)  { .tc-wrap { --tc-scale: 0.46; } }
            @media (max-width: 480px)  { .tc-wrap { --tc-scale: 0.34; } }
          `}</style>
        </div>
      </Card>

      <TradeShareDialog open={shareOpen} onOpenChange={setShareOpen} trade={cardData} />
    </div>
  );
};

export default TradeDetail;
