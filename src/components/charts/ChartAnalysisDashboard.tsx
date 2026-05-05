import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { MasterAnalyzer, fetchRealOHLCV } from "@/utils/chartAnalysis";
import type { FullAnalysis } from "@/utils/chartAnalysis/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Slider } from "@/components/ui/slider";
import {
  X, ChevronDown, ChevronRight, RefreshCw, TrendingUp, TrendingDown, Minus,
  Target, ShieldAlert, Droplets, BarChart3, Layers, Activity, Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  symbol: string;
  interval: string;
  onClose: () => void;
}

export function ChartAnalysisDashboard({ symbol, interval, onClose }: Props) {
  const [analysis, setAnalysis] = useState<FullAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0);
  const [history, setHistory] = useState<FullAnalysis[]>([]);
  const [dataSource, setDataSource] = useState<"live" | "fallback">("live");
  const analyzerRef = useRef(new MasterAnalyzer());

  const runAnalysis = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchRealOHLCV(symbol, interval, 200);
      setDataSource(data.source);
      const result = analyzerRef.current.analyze(data);
      setAnalysis(result);
      setHistory(prev => [result, ...prev].slice(0, 10));
      setUpdated(true);
      setTimeout(() => setUpdated(false), 1500);
    } catch (e) {
      console.error('Analysis error:', e);
    } finally {
      setLoading(false);
    }
  }, [symbol, interval]);

  useEffect(() => {
    runAnalysis();
  }, [runAnalysis]);

  // Auto-refresh every 60s
  useEffect(() => {
    const timer = setInterval(runAnalysis, 60000);
    return () => clearInterval(timer);
  }, [runAnalysis]);

  if (!analysis) {
    return (
      <div className="h-full flex items-center justify-center">
        <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { decision, narrative } = analysis;
  const dirColor = decision.direction === 'LONG' ? 'text-emerald-400' : decision.direction === 'SHORT' ? 'text-red-400' : 'text-muted-foreground';
  const dirBg = decision.direction === 'LONG' ? 'bg-emerald-500/20 border-emerald-500/40' : decision.direction === 'SHORT' ? 'bg-red-500/20 border-red-500/40' : 'bg-muted/30 border-border/40';

  return (
    <div className="h-full flex flex-col bg-card/95 backdrop-blur-md border-l border-border/30">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/30 shrink-0">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold tracking-wide">AI ANALYSIS</span>
          <span className={cn(
            "text-[9px] px-1.5 py-0.5 rounded font-semibold border",
            dataSource === "live"
              ? "text-emerald-400 border-emerald-500/40 bg-emerald-500/10"
              : "text-amber-400 border-amber-500/40 bg-amber-500/10"
          )}>
            {dataSource === "live" ? "● LIVE" : "SIM"}
          </span>
          {updated && <span className="text-[9px] text-emerald-400 animate-pulse">UPDATED</span>}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={runAnalysis} disabled={loading}>
            <RefreshCw className={cn("w-3 h-3", loading && "animate-spin")} />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
            <X className="w-3 h-3" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-3">
          {/* Trade Signal Card */}
          <div className={cn("rounded-lg border p-3 space-y-2", dirBg)}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {decision.direction === 'LONG' ? <TrendingUp className="w-5 h-5 text-emerald-400" /> :
                 decision.direction === 'SHORT' ? <TrendingDown className="w-5 h-5 text-red-400" /> :
                 <Minus className="w-5 h-5 text-muted-foreground" />}
                <span className={cn("text-lg font-black tracking-wider", dirColor)}>
                  {decision.direction}
                </span>
              </div>
              <Badge variant={decision.confidence === 'HIGH' ? 'default' : 'secondary'}
                className={cn("text-[9px]",
                  decision.confidence === 'HIGH' && "bg-emerald-500/80",
                  decision.confidence === 'LOW' && "bg-muted/50"
                )}>
                {decision.confidence}
              </Badge>
            </div>

            {/* Confluence Score Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[9px] text-muted-foreground">
                <span>BEARISH -10</span>
                <span>Score: {decision.confluence_score}</span>
                <span>+10 BULLISH</span>
              </div>
              <div className="h-2 bg-background/50 rounded-full overflow-hidden relative">
                <div className="absolute inset-0 flex">
                  <div className="w-1/2 bg-gradient-to-r from-red-500/30 to-transparent" />
                  <div className="w-1/2 bg-gradient-to-l from-emerald-500/30 to-transparent" />
                </div>
                <div
                  className={cn("absolute top-0 h-full w-1.5 rounded-full transition-all",
                    decision.confluence_score > 0 ? "bg-emerald-400" : decision.confluence_score < 0 ? "bg-red-400" : "bg-muted-foreground"
                  )}
                  style={{ left: `${((decision.confluence_score + 10) / 20) * 100}%`, transform: 'translateX(-50%)' }}
                />
              </div>
            </div>

            {/* Entry/SL/TP */}
            {decision.direction !== 'NEUTRAL' && (
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <div className="bg-background/30 rounded p-1.5">
                  <span className="text-muted-foreground">Entry</span>
                  <p className="font-mono font-semibold">{decision.entry_zone.price_bottom} - {decision.entry_zone.price_top}</p>
                </div>
                <div className="bg-background/30 rounded p-1.5">
                  <span className="text-red-400">Stop Loss</span>
                  <p className="font-mono font-semibold">{decision.stop_loss}</p>
                </div>
                <div className="bg-background/30 rounded p-1.5">
                  <span className="text-emerald-400">TP1 (1:1)</span>
                  <p className="font-mono font-semibold">{decision.take_profit_1}</p>
                </div>
                <div className="bg-background/30 rounded p-1.5">
                  <span className="text-emerald-400">TP2 (1:2)</span>
                  <p className="font-mono font-semibold">{decision.take_profit_2}</p>
                </div>
                <div className="bg-background/30 rounded p-1.5">
                  <span className="text-emerald-400">TP3 (1:3)</span>
                  <p className="font-mono font-semibold">{decision.take_profit_3}</p>
                </div>
                <div className="bg-background/30 rounded p-1.5">
                  <span className="text-primary">R:R</span>
                  <p className="font-mono font-semibold text-primary">{decision.risk_reward}R</p>
                </div>
              </div>
            )}
          </div>

          {/* Key Signals */}
          {decision.key_signals.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-muted-foreground">KEY SIGNALS</span>
              <div className="flex flex-wrap gap-1">
                {decision.key_signals.map((sig, i) => (
                  <Badge key={i} variant="outline" className="text-[9px] bg-background/30">
                    {sig}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Warnings */}
          {decision.warnings.length > 0 && (
            <div className="rounded-md bg-yellow-500/10 border border-yellow-500/30 p-2 space-y-1">
              {decision.warnings.map((w, i) => (
                <p key={i} className="text-[10px] text-yellow-400">⚠️ {w}</p>
              ))}
            </div>
          )}

          {/* Engine Sections */}
          <AnalysisSection icon={<Target className="w-3.5 h-3.5" />} title="ICT Analysis" emoji="📐">
            <div className="space-y-1.5">
              <MiniTable title="Order Blocks" items={analysis.ict.orderBlocks.slice(0, 5).map(ob => ({
                label: `${ob.type} OB`, value: `${ob.bottom.toFixed(4)} - ${ob.top.toFixed(4)}`,
                badge: ob.mitigated ? 'mitigated' : 'active',
                badgeColor: ob.mitigated ? 'text-muted-foreground' : ob.type === 'bullish' ? 'text-emerald-400' : 'text-red-400',
              }))} />
              <MiniTable title="Fair Value Gaps" items={analysis.ict.fvgs.filter(f => !f.filled).slice(0, 5).map(f => ({
                label: `${f.type} FVG`, value: `${f.bottom.toFixed(4)} - ${f.top.toFixed(4)}`,
                badge: f.filled ? 'filled' : 'open',
                badgeColor: f.filled ? 'text-muted-foreground' : 'text-primary',
              }))} />
              {analysis.ict.ote && (
                <div className="bg-background/30 rounded p-1.5 text-[10px]">
                  <span className="text-muted-foreground font-semibold">OTE Zone</span>
                  <p className="font-mono">{analysis.ict.ote.ote_low.toFixed(4)} — {analysis.ict.ote.ote_mid.toFixed(4)} — {analysis.ict.ote.ote_high.toFixed(4)}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-1">
                {analysis.ict.killZones.map(kz => (
                  <Badge key={kz.name} variant={kz.isActive ? "default" : "outline"} className={cn("text-[9px]", kz.isActive && "bg-primary/80 animate-pulse")}>
                    {kz.name} {kz.isActive ? '🟢' : '⚪'}
                  </Badge>
                ))}
              </div>
              {analysis.ict.sweeps.length > 0 && (
                <MiniTable title="Sweeps" items={analysis.ict.sweeps.slice(0, 3).map(s => ({
                  label: s.type.replace('_', ' '), value: s.price.toFixed(4),
                  badge: s.reversal_confirmed ? 'confirmed' : 'pending',
                  badgeColor: s.reversal_confirmed ? 'text-emerald-400' : 'text-yellow-400',
                }))} />
              )}
            </div>
          </AnalysisSection>

          <AnalysisSection icon={<Layers className="w-3.5 h-3.5" />} title="SMC Analysis" emoji="🏦">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[10px]">
                <span className="text-muted-foreground">Trend:</span>
                <Badge variant="outline" className={cn("text-[9px]",
                  analysis.smc.structure.trend === 'BULLISH' ? 'text-emerald-400 border-emerald-400/30' :
                  analysis.smc.structure.trend === 'BEARISH' ? 'text-red-400 border-red-400/30' : ''
                )}>{analysis.smc.structure.trend}</Badge>
                {analysis.smc.premiumDiscount && (
                  <Badge variant="outline" className={cn("text-[9px]",
                    analysis.smc.premiumDiscount.current_zone === 'discount' ? 'text-emerald-400' : 'text-red-400'
                  )}>{analysis.smc.premiumDiscount.current_zone.toUpperCase()} ZONE</Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-1 text-[9px]">
                {analysis.smc.structure.structure_points.slice(-8).map((sp, i) => (
                  <span key={i} className={cn("font-mono",
                    (sp.type === 'HH' || sp.type === 'HL') ? 'text-emerald-400' : 'text-red-400'
                  )}>{sp.type}</span>
                ))}
              </div>
              {analysis.smc.structure.last_bos && (
                <p className="text-[10px] text-muted-foreground">
                  Last BOS: <span className={analysis.smc.structure.last_bos.type === 'bullish_bos' ? 'text-emerald-400' : 'text-red-400'}>
                    {analysis.smc.structure.last_bos.type.replace('_', ' ')} at {analysis.smc.structure.last_bos.price.toFixed(4)}
                  </span>
                </p>
              )}
              {analysis.smc.structure.last_choch && (
                <p className="text-[10px] text-yellow-400">
                  ⚠️ CHoCH: {analysis.smc.structure.last_choch.type.replace('_', ' ')} at {analysis.smc.structure.last_choch.price.toFixed(4)}
                </p>
              )}
              <MiniTable title="Supply/Demand" items={analysis.smc.supplyDemand.slice(0, 4).map(sd => ({
                label: `${sd.type} zone`, value: `${sd.bottom.toFixed(4)} - ${sd.top.toFixed(4)}`,
                badge: sd.strength, badgeColor: sd.strength === 'strong' ? 'text-emerald-400' : sd.strength === 'weak' ? 'text-yellow-400' : 'text-red-400',
              }))} />
              {analysis.smc.patterns.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[9px] font-semibold text-muted-foreground">PATTERNS</span>
                  {analysis.smc.patterns.slice(0, 3).map((p, i) => (
                    <div key={i} className="bg-background/30 rounded p-1.5 text-[10px]">
                      <span className={p.bias === 'bullish' ? 'text-emerald-400' : 'text-red-400'}>{p.pattern}</span>
                      <span className="text-muted-foreground ml-1">— {p.description}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </AnalysisSection>

          <AnalysisSection icon={<BarChart3 className="w-3.5 h-3.5" />} title="Support & Resistance" emoji="📊">
            <div className="space-y-1.5">
              {analysis.sr.keyLevels.nearest_resistance && (
                <div className="text-[10px]">
                  <span className="text-red-400">Nearest Resistance:</span>{' '}
                  <span className="font-mono">{analysis.sr.keyLevels.nearest_resistance.price.toFixed(4)}</span>
                  <span className="text-muted-foreground ml-1">({analysis.sr.keyLevels.nearest_resistance.distance_pct.toFixed(2)}%)</span>
                </div>
              )}
              {analysis.sr.keyLevels.nearest_support && (
                <div className="text-[10px]">
                  <span className="text-emerald-400">Nearest Support:</span>{' '}
                  <span className="font-mono">{analysis.sr.keyLevels.nearest_support.price.toFixed(4)}</span>
                  <span className="text-muted-foreground ml-1">({analysis.sr.keyLevels.nearest_support.distance_pct.toFixed(2)}%)</span>
                </div>
              )}
              <MiniTable title="Key Levels" items={[
                ...analysis.sr.keyLevels.resistances.slice(0, 3).map(r => ({
                  label: `R ${r.type}`, value: r.price.toFixed(4),
                  badge: `${r.touches}T / S${r.strength}`, badgeColor: 'text-red-400',
                })),
                ...analysis.sr.keyLevels.supports.slice(0, 3).map(s => ({
                  label: `S ${s.type}`, value: s.price.toFixed(4),
                  badge: `${s.touches}T / S${s.strength}`, badgeColor: 'text-emerald-400',
                })),
              ]} />
              {analysis.sr.trendLines.length > 0 && (
                <div className="text-[10px] space-y-0.5">
                  {analysis.sr.trendLines.slice(0, 2).map((tl, i) => (
                    <p key={i}>
                      <span className={tl.type === 'support' ? 'text-emerald-400' : 'text-red-400'}>
                        {tl.type} trendline
                      </span>
                      <span className="text-muted-foreground"> at {tl.current_value.toFixed(4)}</span>
                      {tl.broken && <span className="text-yellow-400 ml-1">BROKEN</span>}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </AnalysisSection>

          <AnalysisSection icon={<ShieldAlert className="w-3.5 h-3.5" />} title="Trap Analysis" emoji="🪤">
            <div className="space-y-1.5">
              {analysis.trap.bullTraps.length === 0 && analysis.trap.bearTraps.length === 0 &&
               analysis.trap.fakeouts.length === 0 && analysis.trap.stopHunts.length === 0 && (
                <p className="text-[10px] text-muted-foreground">No traps detected</p>
              )}
              <MiniTable title="Traps" items={[
                ...analysis.trap.bullTraps.slice(0, 2).map(t => ({
                  label: 'Bull Trap', value: t.breakout_price.toFixed(4),
                  badge: t.confidence, badgeColor: t.confirmed ? 'text-red-400' : 'text-yellow-400',
                })),
                ...analysis.trap.bearTraps.slice(0, 2).map(t => ({
                  label: 'Bear Trap', value: t.breakout_price.toFixed(4),
                  badge: t.confidence, badgeColor: t.confirmed ? 'text-emerald-400' : 'text-yellow-400',
                })),
              ]} />
              <MiniTable title="Stop Hunts" items={analysis.trap.stopHunts.slice(0, 3).map(h => ({
                label: h.type.replace(/_/g, ' '), value: h.hunt_price.toFixed(4),
                badge: h.strength, badgeColor: h.strength === 'HIGH' ? 'text-red-400' : 'text-yellow-400',
              }))} />
              <MiniTable title="Liquidity Grabs" items={analysis.trap.liquidityGrabs.slice(0, 3).map(g => ({
                label: g.type.replace(/_/g, ' '), value: `${g.price.toFixed(4)} (${g.volume_spike}x vol)`,
                badge: `${g.reversal_strength}/10`, badgeColor: 'text-primary',
              }))} />
            </div>
          </AnalysisSection>

          <AnalysisSection icon={<Droplets className="w-3.5 h-3.5" />} title="Liquidity" emoji="💧">
            <div className="space-y-1.5">
              <MiniTable title="Liquidity Pools" items={analysis.liquidity.pools.slice(0, 4).map(p => ({
                label: `${p.type} (${p.count}x)`, value: p.price.toFixed(4),
                badge: `${p.size} ${p.distance_from_current_pct.toFixed(1)}%`,
                badgeColor: p.type === 'EQH' ? 'text-red-400' : 'text-emerald-400',
              }))} />
              {analysis.liquidity.buySellLiquidity.next_likely_target && (
                <div className="bg-background/30 rounded p-1.5 text-[10px]">
                  <span className="text-muted-foreground">Next sweep target: </span>
                  <span className={analysis.liquidity.buySellLiquidity.direction_of_sweep === 'up' ? 'text-emerald-400' : 'text-red-400'}>
                    {analysis.liquidity.buySellLiquidity.direction_of_sweep === 'up' ? '↑' : '↓'}{' '}
                    {analysis.liquidity.buySellLiquidity.next_likely_target.price.toFixed(4)}
                  </span>
                </div>
              )}
              <div className="bg-background/30 rounded p-1.5 text-[10px]">
                <span className="text-muted-foreground">Delta: </span>
                <span className={
                  analysis.liquidity.delta.net_bias === 'buying' ? 'text-emerald-400' :
                  analysis.liquidity.delta.net_bias === 'selling' ? 'text-red-400' : 'text-muted-foreground'
                }>
                  {analysis.liquidity.delta.net_bias.toUpperCase()}
                </span>
                {analysis.liquidity.delta.divergence && (
                  <span className="text-yellow-400 ml-1">⚠️ {analysis.liquidity.delta.divergence_type.replace('_', ' ')}</span>
                )}
              </div>
              {analysis.liquidity.voids.length > 0 && (
                <MiniTable title="Price Voids" items={analysis.liquidity.voids.slice(0, 3).map(v => ({
                  label: 'Void', value: `${v.bottom.toFixed(4)} - ${v.top.toFixed(4)}`,
                  badge: v.fill_probability, badgeColor: v.fill_probability === 'high' ? 'text-yellow-400' : 'text-muted-foreground',
                }))} />
              )}
            </div>
          </AnalysisSection>

          {/* Narrative */}
          <div className="rounded-lg border border-border/30 bg-background/30 p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Zap className="w-3.5 h-3.5 text-primary" />
              <span className="text-[10px] font-bold tracking-wide">NARRATIVE REPORT</span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">{narrative}</p>
          </div>

          {/* Confidence Threshold */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-muted-foreground">Min Confidence</span>
              <span className="font-mono">{confidenceThreshold}/10</span>
            </div>
            <Slider
              value={[confidenceThreshold]}
              onValueChange={([v]) => setConfidenceThreshold(v)}
              max={10} step={1}
              className="h-4"
            />
          </div>

          {/* History */}
          {history.length > 1 && (
            <div className="space-y-1">
              <span className="text-[9px] font-semibold text-muted-foreground">SIGNAL HISTORY</span>
              {history.slice(1, 6).map((h, i) => (
                <div key={i} className="flex items-center justify-between text-[9px] py-0.5 border-b border-border/10">
                  <span className="text-muted-foreground">{new Date(h.timestamp).toLocaleTimeString()}</span>
                  <Badge variant="outline" className={cn("text-[8px]",
                    h.decision.direction === 'LONG' ? 'text-emerald-400' :
                    h.decision.direction === 'SHORT' ? 'text-red-400' : ''
                  )}>{h.decision.direction} ({h.decision.confluence_score})</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

// Collapsible section component
function AnalysisSection({ icon, title, emoji, children }: { icon: React.ReactNode; title: string; emoji: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 w-full text-left py-1.5 px-2 rounded-md hover:bg-muted/30 transition-colors">
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        {icon}
        <span className="text-[11px] font-semibold flex-1">{emoji} {title}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="pl-7 pr-1 pb-1">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

// Mini table for listing items
function MiniTable({ title, items }: { title: string; items: { label: string; value: string; badge: string; badgeColor: string }[] }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-0.5">
      <span className="text-[9px] font-semibold text-muted-foreground uppercase">{title}</span>
      {items.map((item, i) => (
        <div key={i} className="flex items-center justify-between text-[10px] py-0.5">
          <span className="text-muted-foreground truncate mr-1">{item.label}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[9px]">{item.value}</span>
            <span className={cn("text-[8px] font-semibold", item.badgeColor)}>{item.badge}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
