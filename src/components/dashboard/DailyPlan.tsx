import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Clock3, Minus, ShieldCheck, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useDailyPlan, localDay } from "@/hooks/useDailyPlan";
import { useTrades } from "@/hooks/useTrades";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { useRiskLockdown } from "@/hooks/useRiskLockdown";
import { calculateTradeMetrics } from "@/utils/tradeCalculations";

const checks = ["Risk defined", "Setup confirmed", "Mindset checked"];
export function DailyPlan({ compact = false }: { compact?: boolean }) {
  const { plan, update, saveError } = useDailyPlan();
  const { trades, isLoading } = useTrades();
  const { settings } = useRiskSettings();
  const { locked } = useRiskLockdown();
  const todayTrades = trades.filter(t => (t.exit_date || t.entry_date) === localDay() && t.exit_price !== null);
  const pnl = todayTrades.reduce((sum, t) => sum + calculateTradeMetrics(t).pnlNet, 0);
  const lossLimit = settings ? settings.account_balance * settings.daily_loss_limit_percent / 100 : null;
  const exceeded = lossLimit != null && lossLimit > 0 && pnl <= -lossLimit;
  const ready = plan.checks.length === checks.length && plan.news !== "unchecked";
  const status = locked ? "LOCKDOWN" : exceeded ? "LOSS LIMIT REACHED" : ready ? "PLAN COMPLETE" : "PREPARE";
  return <section className={`liquid-widget daily-plan ${compact ? "daily-plan-compact" : ""}`} aria-label="Today's Plan">
    <header className="daily-plan-header">
      <div className="flex items-center gap-3 min-w-0"><Target className="w-5 h-5 text-primary shrink-0" /><div><h2 className="text-lg font-semibold">Today's Plan</h2><p className="text-xs text-muted-foreground">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p></div></div>
      <span className={`plan-status ${locked || exceeded ? "text-destructive" : ready ? "text-success" : "text-muted-foreground"}`}>{status}</span>
    </header>
    <div className="daily-plan-options">
      <div><label className="plan-label">Market bias</label><div className="plan-segments" role="group" aria-label="Market bias">
        {([['bullish', 'Bullish', TrendingUp], ['bearish', 'Bearish', TrendingDown], ['neutral', 'Neutral', Minus]] as const).map(([value, label, Icon]) => <Button key={value} variant="ghost" className="plan-choice" aria-pressed={plan.bias === value} onClick={() => update({ bias: value })}><Icon className="w-4 h-4 shrink-0" /><span>{label}</span></Button>)}
      </div></div>
      <div><label className="plan-label"><Clock3 className="w-3.5 h-3.5" />Session</label><div className="plan-segments plan-session" role="group" aria-label="Session">
        {([['asia', 'Asia'], ['london', 'London'], ['ny', 'New York'], ['other', 'Off hours']] as const).map(([value, label]) => <Button key={value} variant="ghost" className="plan-choice" aria-pressed={plan.session === value} onClick={() => update({ session: value })}>{label}</Button>)}
      </div></div>
      <div><label className="plan-label">News review</label><div className="plan-segments" role="group" aria-label="News review">
        {([['unchecked', 'Not reviewed'], ['clear', 'Clear'], ['high', 'High impact']] as const).map(([value, label]) => <Button key={value} variant="ghost" className="plan-choice" aria-pressed={plan.news === value} onClick={() => update({ news: value })}>{label}</Button>)}
      </div></div>
    </div>
    <div className="plan-checks">{checks.map(label => <label key={label} className="flex items-center gap-2 text-sm cursor-pointer"><Checkbox checked={plan.checks.includes(label)} onCheckedChange={checked => update({ checks: checked ? [...plan.checks.filter(c => c !== label), label] : plan.checks.filter(c => c !== label) })} />{label}</label>)}</div>
    {!compact && <div className="space-y-4">
      <div><label htmlFor="daily-plan-focus" className="plan-label">One focus for today</label><Input id="daily-plan-focus" maxLength={180} value={plan.focus} placeholder="Wait for confirmation before entering" onChange={e => update({ focus: e.target.value })} /></div>
      <div className="plan-context">
        <div><span>Today's net P&L</span><strong>{isLoading ? "…" : `${pnl < 0 ? "−" : "+"}$${Math.abs(pnl).toLocaleString(undefined, { maximumFractionDigits: 2 })}`}</strong></div>
        <div><span>Closed trades</span><strong>{isLoading ? "…" : todayTrades.length}</strong></div>
        <div><span>Daily loss limit</span><strong>{lossLimit != null ? `$${lossLimit.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : "Not set"}</strong></div>
        <div><span>Risk per trade</span><strong>{settings ? `${settings.max_risk_per_trade_percent}%` : "Not set"}</strong></div>
      </div>
      {plan.news === "high" && <p className="text-sm text-muted-foreground">High-impact news marked. Review event timing before executing.</p>}
      {(locked || exceeded) && <p className="text-sm text-destructive">{locked ? "Risk Lockdown is active." : "Today's closed-trade losses have reached your configured daily limit."}</p>}
    </div>}
    <footer className="daily-plan-footer"><span className="text-xs text-muted-foreground flex items-center gap-1.5"><Check className="w-3.5 h-3.5" />{saveError ? "Could not save on this device" : "Saved on this device"}</span><Button variant="ghost" size="sm" asChild><Link to={compact ? "/ai-hub" : "/risk-command"}>{compact ? "Open plan" : "Risk Center"}{compact ? <ArrowUpRight className="w-4 h-4 ml-1" /> : <ShieldCheck className="w-4 h-4 ml-1" />}</Link></Button></footer>
  </section>;
}