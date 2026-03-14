import { useState } from "react";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { useSidebarState } from "@/hooks/useSidebarState";
import { useTrades } from "@/hooks/useTrades";
import { calculateAdvancedMetrics } from "@/utils/advancedMetrics";
import { useTradeAlerts } from "@/hooks/useTradeAlerts";
import { useReportGeneration } from "@/hooks/useReportGeneration";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { 
  TrendingUp, TrendingDown, Activity, Shield, Brain, 
  AlertTriangle, FileText, BarChart3, Clock, Target,
  Zap, DollarSign, Percent, Award, Flame, Snowflake,
  Download, RefreshCw, Bell, ChevronRight
} from "lucide-react";

// =====================================================================
// STAT CARD COMPONENT
// =====================================================================
function StatCard({ label, value, icon: Icon, color = "primary", subtitle, trend }: {
  label: string; value: string | number; icon: any; color?: string; subtitle?: string; trend?: "up" | "down" | "neutral";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border/40 bg-card/60 backdrop-blur-xl p-4 hover:border-primary/30 transition-all"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold mt-1 tracking-tight">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className={`p-2 rounded-lg bg-${color}/10`}>
          <Icon className={`w-5 h-5 text-${color}`} />
        </div>
      </div>
      {trend && (
        <div className={`flex items-center gap-1 mt-2 text-xs ${trend === "up" ? "text-green-500" : trend === "down" ? "text-red-500" : "text-muted-foreground"}`}>
          {trend === "up" ? <TrendingUp className="w-3 h-3" /> : trend === "down" ? <TrendingDown className="w-3 h-3" /> : null}
          <span>{trend === "up" ? "Positive" : trend === "down" ? "Negative" : "Neutral"}</span>
        </div>
      )}
    </motion.div>
  );
}

// =====================================================================
// ALERT CARD COMPONENT
// =====================================================================
function AlertCard({ alert }: { alert: any }) {
  const severityColors: Record<string, string> = {
    critical: "bg-destructive/10 border-destructive/30 text-destructive",
    warning: "bg-yellow-500/10 border-yellow-500/30 text-yellow-500",
    info: "bg-blue-500/10 border-blue-500/30 text-blue-500",
  };
  return (
    <div className={`rounded-lg border p-3 ${severityColors[alert.severity] || severityColors.info}`}>
      <div className="flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium">{alert.message}</p>
          <p className="text-xs opacity-70 mt-1">{alert.alert_type.replace(/_/g, " ")}</p>
        </div>
        <Badge variant="outline" className="ml-auto text-[10px]">{alert.severity}</Badge>
      </div>
    </div>
  );
}

// =====================================================================
// REPORT VIEWER
// =====================================================================
function ReportViewer({ report, coaching }: { report: any; coaching: string }) {
  if (!report) return null;
  
  return (
    <div className="space-y-4">
      <Card className="bg-card/60 backdrop-blur-xl border-border/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            {report.period.type.charAt(0).toUpperCase() + report.period.type.slice(1)} Report
            <Badge variant="outline" className="ml-2">{report.period.start} → {report.period.end}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <p className="text-2xl font-bold">{report.summary.totalTrades}</p>
              <p className="text-xs text-muted-foreground">Trades</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <p className="text-2xl font-bold">{report.summary.winRate}%</p>
              <p className="text-xs text-muted-foreground">Win Rate</p>
            </div>
            <div className={`text-center p-3 rounded-lg ${parseFloat(report.summary.totalPnL) >= 0 ? "bg-green-500/10" : "bg-red-500/10"}`}>
              <p className={`text-2xl font-bold ${parseFloat(report.summary.totalPnL) >= 0 ? "text-green-500" : "text-red-500"}`}>${report.summary.totalPnL}</p>
              <p className="text-xs text-muted-foreground">Net P&L</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <p className="text-2xl font-bold">{report.summary.profitFactor}</p>
              <p className="text-xs text-muted-foreground">Profit Factor</p>
            </div>
          </div>

          {/* Best/Worst Trades */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <h4 className="text-sm font-semibold text-green-500 mb-2">🏆 Best Trades</h4>
              {report.bestTrades.map((t: any, i: number) => (
                <div key={i} className="flex justify-between text-sm p-2 rounded bg-green-500/5">
                  <span>{t.instrument}</span>
                  <span className="font-mono text-green-500">+${t.pnl}</span>
                </div>
              ))}
            </div>
            <div>
              <h4 className="text-sm font-semibold text-red-500 mb-2">💀 Worst Trades</h4>
              {report.worstTrades.map((t: any, i: number) => (
                <div key={i} className="flex justify-between text-sm p-2 rounded bg-red-500/5">
                  <span>{t.instrument}</span>
                  <span className="font-mono text-red-500">${t.pnl}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Breakdown */}
          {Object.keys(report.dailyBreakdown || {}).length > 0 && (
            <div className="mb-6">
              <h4 className="text-sm font-semibold mb-2">📅 Daily P&L</h4>
              <div className="grid grid-cols-7 gap-1">
                {Object.entries(report.dailyBreakdown).map(([date, pnl]: [string, any]) => (
                  <div key={date} className={`text-center p-2 rounded text-xs ${pnl >= 0 ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"}`}>
                    <div className="font-mono text-[10px]">{date.slice(5)}</div>
                    <div className="font-bold">${Number(pnl).toFixed(0)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {coaching && (
        <Card className="bg-card/60 backdrop-blur-xl border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              AI Coaching Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap">{coaching}</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// =====================================================================
// MAIN PAGE
// =====================================================================
export default function StatsCenter() {
  const { isCollapsed } = useSidebarState();
  const { trades, isLoading } = useTrades();
  const { alerts, summary, isLoading: alertsLoading, refetch: refetchAlerts, rules, updateRules } = useTradeAlerts();
  const { generateReport } = useReportGeneration();
  const [reportData, setReportData] = useState<any>(null);

  const metrics = !isLoading && trades.length > 0 ? calculateAdvancedMetrics(trades) : null;

  const handleGenerateReport = async (type: string) => {
    const result = await generateReport.mutateAsync({ reportType: type });
    setReportData(result);
  };

  return (
    <div className="min-h-screen bg-background/80">
      <NotionSidebar />
      <main className={`transition-all duration-300 ${isCollapsed ? "ml-16" : "ml-64"} p-6`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary" />
              Stats Center
            </h1>
            <p className="text-sm text-muted-foreground">Multi-Agent AI Trading Analysis</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetchAlerts()}>
              <RefreshCw className="w-4 h-4 mr-1" /> Refresh
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-32" />)}
          </div>
        ) : !metrics ? (
          <Card className="p-12 text-center bg-card/60">
            <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Trade Data</h3>
            <p className="text-muted-foreground">Add trades to see your 50+ performance metrics</p>
          </Card>
        ) : (
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="bg-card/60 backdrop-blur-xl border border-border/40 p-1">
              <TabsTrigger value="overview">📊 Overview</TabsTrigger>
              <TabsTrigger value="risk">🛡️ Risk</TabsTrigger>
              <TabsTrigger value="ratios">📈 Ratios</TabsTrigger>
              <TabsTrigger value="time">⏱️ Time</TabsTrigger>
              <TabsTrigger value="alerts" className="relative">
                🔔 Alerts
                {alerts.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-destructive text-destructive-foreground rounded-full">{alerts.length}</span>
                )}
              </TabsTrigger>
              <TabsTrigger value="reports">📄 Reports</TabsTrigger>
            </TabsList>

            {/* =================== OVERVIEW =================== */}
            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
                <StatCard label="Total Trades" value={metrics.totalTrades} icon={BarChart3} />
                <StatCard label="Win Rate" value={`${metrics.winRate.toFixed(1)}%`} icon={Target} trend={metrics.winRate >= 50 ? "up" : "down"} />
                <StatCard label="Net P&L" value={`$${metrics.totalPnL.toFixed(2)}`} icon={DollarSign} trend={metrics.totalPnL >= 0 ? "up" : "down"} />
                <StatCard label="Profit Factor" value={metrics.profitFactor === Infinity ? "∞" : metrics.profitFactor.toFixed(2)} icon={TrendingUp} />
                <StatCard label="Expectancy" value={`$${metrics.expectancy.toFixed(2)}`} icon={Zap} trend={metrics.expectancy >= 0 ? "up" : "down"} />
                <StatCard label="Avg Win" value={`$${metrics.avgWin.toFixed(2)}`} icon={TrendingUp} color="primary" />
                <StatCard label="Avg Loss" value={`$${metrics.avgLoss.toFixed(2)}`} icon={TrendingDown} color="destructive" />
                <StatCard label="Largest Win" value={`$${metrics.largestWin.toFixed(2)}`} icon={Award} />
                <StatCard label="Largest Loss" value={`$${metrics.largestLoss.toFixed(2)}`} icon={Flame} color="destructive" />
                <StatCard label="Avg R:R" value={metrics.avgRR.toFixed(2)} icon={Target} />
                <StatCard label="Gross Profit" value={`$${metrics.grossProfit.toFixed(2)}`} icon={TrendingUp} />
                <StatCard label="Gross Loss" value={`$${metrics.grossLoss.toFixed(2)}`} icon={TrendingDown} color="destructive" />
                <StatCard label="Win/Loss Ratio" value={metrics.winLossRatio.toFixed(2)} icon={Percent} />
                <StatCard label="Break Even" value={`${metrics.breakEvenRate.toFixed(1)}%`} icon={Activity} />
                <StatCard label="ROI" value={`${metrics.roi.toFixed(2)}%`} icon={TrendingUp} trend={metrics.roi >= 0 ? "up" : "down"} />
              </div>

              {/* Instrument breakdown */}
              <Card className="bg-card/60 backdrop-blur-xl border-border/40">
                <CardHeader><CardTitle className="text-sm">📊 Performance by Instrument</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(metrics.instrumentStats)
                      .sort(([,a], [,b]) => b.pnl - a.pnl)
                      .slice(0, 10)
                      .map(([sym, data]) => (
                        <div key={sym} className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/20">
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold">{sym}</span>
                            <Badge variant="outline" className="text-[10px]">{data.trades} trades</Badge>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-muted-foreground">{data.winRate.toFixed(0)}% WR</span>
                            <span className="text-muted-foreground">{data.avgRR.toFixed(1)} R:R</span>
                            <span className={`font-mono font-bold ${data.pnl >= 0 ? "text-green-500" : "text-red-500"}`}>
                              ${data.pnl.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* =================== RISK =================== */}
            <TabsContent value="risk" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Max Drawdown" value={`$${metrics.maxDrawdown.toFixed(2)}`} icon={TrendingDown} color="destructive" />
                <StatCard label="Max DD %" value={`${metrics.maxDrawdownPercent.toFixed(1)}%`} icon={TrendingDown} color="destructive" />
                <StatCard label="Max Consec Wins" value={metrics.maxConsecutiveWins} icon={Flame} />
                <StatCard label="Max Consec Losses" value={metrics.maxConsecutiveLosses} icon={Snowflake} color="destructive" />
                <StatCard label="Avg Risk/Trade" value={`$${metrics.avgRiskPerTrade.toFixed(2)}`} icon={Shield} />
                <StatCard label="Recovery Factor" value={metrics.recoveryFactor.toFixed(2)} icon={RefreshCw} />
                <StatCard label="Kelly %" value={`${metrics.kellyPercent.toFixed(1)}%`} icon={Percent} subtitle="Optimal bet size" />
                <StatCard label="Payoff Ratio" value={metrics.payoffRatio.toFixed(2)} icon={Target} />
                <StatCard label="Current Streak" value={`${metrics.currentStreak.count} ${metrics.currentStreak.type}s`} icon={metrics.currentStreak.type === "win" ? Flame : Snowflake} color={metrics.currentStreak.type === "win" ? "primary" : "destructive"} />
                <StatCard label="Total Fees" value={`$${metrics.totalFees.toFixed(2)}`} icon={DollarSign} />
                <StatCard label="Total Swap" value={`$${metrics.totalSwap.toFixed(2)}`} icon={DollarSign} />
                <StatCard label="Fees Impact" value={`${metrics.feesImpactPercent.toFixed(1)}%`} icon={Percent} subtitle="of gross profit" />
              </div>
            </TabsContent>

            {/* =================== RATIOS =================== */}
            <TabsContent value="ratios" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <Card className="bg-card/60 backdrop-blur-xl border-border/40 p-6">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground uppercase mb-1">Sharpe Ratio</p>
                    <p className="text-4xl font-bold">{metrics.sharpeRatio.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {metrics.sharpeRatio > 2 ? "🟢 Excellent" : metrics.sharpeRatio > 1 ? "🟡 Good" : metrics.sharpeRatio > 0 ? "🟠 Below average" : "🔴 Poor"}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">Risk-adjusted return (annualized)</p>
                  </div>
                </Card>
                <Card className="bg-card/60 backdrop-blur-xl border-border/40 p-6">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground uppercase mb-1">Sortino Ratio</p>
                    <p className="text-4xl font-bold">{metrics.sortinoRatio.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {metrics.sortinoRatio > 2 ? "🟢 Excellent" : metrics.sortinoRatio > 1 ? "🟡 Good" : "🔴 Below average"}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">Downside-only deviation</p>
                  </div>
                </Card>
                <Card className="bg-card/60 backdrop-blur-xl border-border/40 p-6">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground uppercase mb-1">Calmar Ratio</p>
                    <p className="text-4xl font-bold">{metrics.calmarRatio.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {metrics.calmarRatio > 3 ? "🟢 Excellent" : metrics.calmarRatio > 1 ? "🟡 Good" : "🔴 Below average"}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">Return / Max Drawdown</p>
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Profit Factor" value={metrics.profitFactor === Infinity ? "∞" : metrics.profitFactor.toFixed(2)} icon={TrendingUp} />
                <StatCard label="Expectancy" value={`$${metrics.expectancy.toFixed(2)}`} icon={Zap} />
                <StatCard label="Kelly %" value={`${metrics.kellyPercent.toFixed(1)}%`} icon={Percent} />
                <StatCard label="Recovery Factor" value={metrics.recoveryFactor.toFixed(2)} icon={RefreshCw} />
              </div>
            </TabsContent>

            {/* =================== TIME =================== */}
            <TabsContent value="time" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Avg Hold Time" value={metrics.avgHoldTime} icon={Clock} />
                <StatCard label="Trades/Day" value={metrics.tradesPerDay.toFixed(1)} icon={Activity} />
                <StatCard label="Trades/Week" value={metrics.tradesPerWeek.toFixed(1)} icon={Activity} />
                <StatCard label="Trades/Month" value={metrics.tradesPerMonth.toFixed(1)} icon={Activity} />
                <StatCard label="Best Day" value={metrics.bestDay} icon={Award} />
                <StatCard label="Worst Day" value={metrics.worstDay} icon={Flame} color="destructive" />
                <StatCard label="Best Month" value={metrics.bestMonth} icon={Award} />
                <StatCard label="Worst Month" value={metrics.worstMonth} icon={Flame} color="destructive" />
                <StatCard label="Profitable Months" value={metrics.profitableMonths} icon={TrendingUp} />
                <StatCard label="Unprofitable Months" value={metrics.unprofitableMonths} icon={TrendingDown} color="destructive" />
              </div>

              {/* Session Stats */}
              <Card className="bg-card/60 backdrop-blur-xl border-border/40">
                <CardHeader><CardTitle className="text-sm">🌍 Session Performance</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {Object.entries(metrics.sessionStats).map(([session, data]) => (
                      <div key={session} className="p-4 rounded-lg bg-muted/20 border border-border/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold capitalize">{session}</span>
                          <Badge variant="outline">{data.trades} trades</Badge>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Win Rate: {data.winRate.toFixed(0)}%</span>
                          <span className={data.pnl >= 0 ? "text-green-500" : "text-red-500"}>${data.pnl.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Hourly Stats */}
              <Card className="bg-card/60 backdrop-blur-xl border-border/40">
                <CardHeader><CardTitle className="text-sm">⏰ Hourly Performance</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-6 md:grid-cols-12 gap-1">
                    {Array.from({ length: 24 }, (_, h) => {
                      const data = metrics.hourlyStats[h];
                      const pnl = data?.pnl || 0;
                      return (
                        <div key={h} className={`text-center p-2 rounded text-[10px] ${pnl > 0 ? "bg-green-500/10 text-green-500" : pnl < 0 ? "bg-red-500/10 text-red-500" : "bg-muted/20 text-muted-foreground"}`}>
                          <div className="font-bold">{h}h</div>
                          <div>{data?.trades || 0}</div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* =================== ALERTS =================== */}
            <TabsContent value="alerts" className="space-y-4">
              {/* Rules Configuration */}
              <Card className="bg-card/60 backdrop-blur-xl border-border/40">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary" />
                    Risk Rules Configuration
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground">Max Daily Loss ($)</label>
                      <Input type="number" value={rules.max_daily_loss_usd || ""} onChange={e => updateRules({ max_daily_loss_usd: Number(e.target.value) })} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Max Trades/Day</label>
                      <Input type="number" value={rules.max_trades_per_day || ""} onChange={e => updateRules({ max_trades_per_day: Number(e.target.value) })} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Max Lot Size</label>
                      <Input type="number" value={rules.max_lot_size || ""} onChange={e => updateRules({ max_lot_size: Number(e.target.value) })} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Min R:R Ratio</label>
                      <Input type="number" step="0.1" value={rules.mandatory_rr_ratio || ""} onChange={e => updateRules({ mandatory_rr_ratio: Number(e.target.value) })} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Consecutive Loss Cooloff</label>
                      <Input type="number" value={rules.consecutive_loss_cooloff || ""} onChange={e => updateRules({ consecutive_loss_cooloff: Number(e.target.value) })} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Blocked Symbols (comma sep)</label>
                      <Input value={(rules.blocked_symbols || []).join(", ")} onChange={e => updateRules({ blocked_symbols: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })} className="mt-1" placeholder="e.g. BTCUSD, XAUUSD" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Summary */}
              {summary && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <StatCard label="Today's P&L" value={`$${summary.dailyPnL}`} icon={DollarSign} trend={parseFloat(summary.dailyPnL) >= 0 ? "up" : "down"} />
                  <StatCard label="Trades Today" value={summary.tradesToday} icon={Activity} />
                  <StatCard label="Consec. Losses" value={summary.consecutiveLosses} icon={Snowflake} color={summary.consecutiveLosses >= 3 ? "destructive" : "primary"} />
                  <StatCard label="Active Alerts" value={summary.alertCount} icon={Bell} color={summary.criticalCount > 0 ? "destructive" : "primary"} />
                </div>
              )}

              {/* Alerts List */}
              <div className="space-y-2">
                {alerts.length === 0 ? (
                  <Card className="p-8 text-center bg-card/60">
                    <Shield className="w-10 h-10 text-green-500 mx-auto mb-3" />
                    <h3 className="font-semibold text-green-500">All Clear</h3>
                    <p className="text-sm text-muted-foreground">No rule violations detected</p>
                  </Card>
                ) : (
                  alerts.map((alert, i) => <AlertCard key={i} alert={alert} />)
                )}
              </div>
            </TabsContent>

            {/* =================== REPORTS =================== */}
            <TabsContent value="reports" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { type: "daily", label: "Daily Summary", icon: "📅", desc: "Today's trades, P&L, and quick coaching" },
                  { type: "weekly", label: "Weekly Review", icon: "📊", desc: "7-day stats + AI coaching report" },
                  { type: "monthly", label: "Monthly Performance", icon: "📈", desc: "Full metrics, strategy breakdown" },
                ].map(r => (
                  <Card key={r.type} className="bg-card/60 backdrop-blur-xl border-border/40 hover:border-primary/30 transition-all cursor-pointer" onClick={() => handleGenerateReport(r.type)}>
                    <CardContent className="p-6 text-center">
                      <div className="text-4xl mb-3">{r.icon}</div>
                      <h3 className="font-semibold mb-1">{r.label}</h3>
                      <p className="text-xs text-muted-foreground mb-4">{r.desc}</p>
                      <Button size="sm" disabled={generateReport.isPending} className="w-full">
                        {generateReport.isPending ? <RefreshCw className="w-4 h-4 animate-spin mr-1" /> : <Download className="w-4 h-4 mr-1" />}
                        Generate
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {reportData && <ReportViewer report={reportData.report} coaching={reportData.coaching} />}
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
