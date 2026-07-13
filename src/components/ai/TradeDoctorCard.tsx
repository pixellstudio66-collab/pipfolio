import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stethoscope, Sparkles, CheckCircle2, XCircle, AlertTriangle, TrendingUp, RefreshCw } from "lucide-react";
import { useTradeDoctor } from "@/hooks/useTradeDoctor";

const scoreColor = (n: number) =>
  n >= 85 ? "text-emerald-400" : n >= 70 ? "text-blue-400" : n >= 55 ? "text-amber-400" : "text-red-400";

export const TradeDoctorCard = ({ tradeId }: { tradeId: string }) => {
  const { report, generatedAt, isLoading, analyze } = useTradeDoctor(tradeId);
  const busy = analyze.isPending;

  return (
    <Card className="p-5 border-primary/30 bg-gradient-to-br from-primary/5 to-purple-500/5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-base">AI Trade Doctor™</h3>
            <p className="text-[11px] text-muted-foreground">
              {report ? `Reviewed ${new Date(generatedAt || Date.now()).toLocaleString()}` : "Post-mortem of this trade"}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant={report ? "outline" : "default"}
          disabled={busy || isLoading}
          onClick={() => analyze.mutate()}
        >
          {busy ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Analyzing…
            </>
          ) : report ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2" /> Re-analyze
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" /> Analyze Trade
            </>
          )}
        </Button>
      </div>

      {!report && !isLoading && !busy && (
        <p className="text-sm text-muted-foreground">
          Run the Trade Doctor to see why this trade won or lost, the mistake made, and what to do differently.
        </p>
      )}

      {isLoading && !report && (
        <div className="text-sm text-muted-foreground animate-pulse">Loading previous review…</div>
      )}

      {report && (
        <div className="space-y-4">
          {/* Score + verdict */}
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className={`text-4xl font-bold ${scoreColor(report.score)}`}>{report.score}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Score</p>
            </div>
            <p className="text-sm font-medium flex-1">{report.verdict}</p>
          </div>

          {/* Tags */}
          {report.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {report.tags.map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/15 text-primary border border-primary/30">
                  {t}
                </span>
              ))}
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-3">
            {report.why_won && (
              <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-1 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <p className="text-xs font-semibold uppercase tracking-wide">Why it won</p>
                </div>
                <p className="text-sm text-foreground/90">{report.why_won}</p>
              </div>
            )}
            {report.why_lost && (
              <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20">
                <div className="flex items-center gap-2 mb-1 text-red-400">
                  <XCircle className="w-4 h-4" />
                  <p className="text-xs font-semibold uppercase tracking-wide">Why it lost</p>
                </div>
                <p className="text-sm text-foreground/90">{report.why_lost}</p>
              </div>
            )}
            {report.mistake && (
              <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
                <div className="flex items-center gap-2 mb-1 text-amber-400">
                  <AlertTriangle className="w-4 h-4" />
                  <p className="text-xs font-semibold uppercase tracking-wide">Mistake</p>
                </div>
                <p className="text-sm text-foreground/90">{report.mistake}</p>
              </div>
            )}
            <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/20 md:col-span-2">
              <div className="flex items-center gap-2 mb-1 text-blue-400">
                <TrendingUp className="w-4 h-4" />
                <p className="text-xs font-semibold uppercase tracking-wide">Do this next time</p>
              </div>
              <p className="text-sm text-foreground/90">{report.improvement}</p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
