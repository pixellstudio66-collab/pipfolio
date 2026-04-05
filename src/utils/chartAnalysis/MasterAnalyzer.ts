import type { OHLCVData, FullAnalysis, TradeDecision } from './types';
import { ICTAnalyzer } from './ICTAnalyzer';
import { SMCAnalyzer } from './SMCAnalyzer';
import { SRAnalyzer } from './SRAnalyzer';
import { TrapAnalyzer } from './TrapAnalyzer';
import { LiquidityAnalyzer } from './LiquidityAnalyzer';
import { roundPrice, inferInstrumentType, inferPrecision } from './helpers';

export class MasterAnalyzer {
  private ict = new ICTAnalyzer();
  private smc = new SMCAnalyzer();
  private sr = new SRAnalyzer();
  private trap = new TrapAnalyzer();
  private liq = new LiquidityAnalyzer();

  analyze(data: OHLCVData): FullAnalysis {
    const { opens, highs, lows, closes, volumes, timestamps, symbol, timeframe } = data;
    const len = closes.length;
    const currentPrice = closes[len - 1];
    const precision = inferPrecision(inferInstrumentType(symbol));
    const rp = (p: number) => roundPrice(p, precision);

    // ICT
    const orderBlocks = this.ict.detectOrderBlocks(highs, lows, opens, closes);
    const fvgs = this.ict.detectFairValueGaps(highs, lows, closes);
    const breakers = this.ict.detectBreakersAndMitigation(orderBlocks, closes);
    const ote = this.ict.detectOptimalTradeEntry(highs, lows, closes);
    const killZones = this.ict.detectKillZones(timestamps);
    const sweeps = this.ict.detectInducementAndSweep(highs, lows, closes);

    // SMC
    const structure = this.smc.detectMarketStructure(highs, lows, closes);
    const swingHigh = ote?.swing_high || Math.max(...highs.slice(-40));
    const swingLow = ote?.swing_low || Math.min(...lows.slice(-40));
    const premiumDiscount = this.smc.detectPremiumDiscountZones(swingHigh, swingLow, currentPrice);
    const supplyDemand = this.smc.detectSupplyDemandZones(highs, lows, opens, closes, volumes);
    const imbalances = this.smc.detectImbalances(highs, lows, closes);
    const patterns = this.smc.detectInstitutionalCandlePatterns(opens, highs, lows, closes, volumes, timestamps);

    // S&R
    const swingLevels = this.sr.detectSwingLevels(highs, lows, closes);
    const keyLevels = this.sr.detectKeyLevels(swingLevels, closes, currentPrice);
    const psychLevels = this.sr.detectPsychologicalLevels(closes, symbol);
    const trendLines = this.sr.detectTrendLines(highs, lows, closes);

    // Trap
    const resistancePrices = keyLevels.resistances.map(r => r.price);
    const supportPrices = keyLevels.supports.map(s => s.price);
    const bullTraps = this.trap.detectBullTrap(highs, closes, opens, resistancePrices);
    const bearTraps = this.trap.detectBearTrap(lows, closes, opens, supportPrices);
    const allSRPrices = [...resistancePrices, ...supportPrices];
    const fakeouts = this.trap.detectFakeout(highs, lows, opens, closes, allSRPrices);
    const stopHunts = this.trap.detectStopHunt(highs, lows, closes, swingLevels);
    const liquidityGrabs = this.trap.detectLiquidityGrab(highs, lows, opens, closes, volumes);

    // Liquidity
    const pools = this.liq.detectLiquidityPools(highs, lows, closes, volumes);
    const buySellLiquidity = this.liq.detectBuySellSideLiquidity(highs, lows, closes);
    const voids = this.liq.detectVoidsAndVacuums(highs, lows, opens, closes, volumes);
    const delta = this.liq.detectCumulativeDeltaImbalance(closes, volumes, opens, highs, lows);

    // Confluence scoring
    let score = 0;
    const bullishSignals: string[] = [];
    const bearishSignals: string[] = [];
    const warnings: string[] = [];

    // Bullish signals
    const unmitigatedBullOB = orderBlocks.filter(ob => ob.type === 'bullish' && !ob.mitigated);
    if (unmitigatedBullOB.length > 0) { score++; bullishSignals.push(`${unmitigatedBullOB.length} bullish order block(s)`); }
    const unfilledBullFVG = fvgs.filter(f => f.type === 'bullish' && !f.filled);
    if (unfilledBullFVG.length > 0) { score++; bullishSignals.push(`${unfilledBullFVG.length} unfilled bullish FVG(s)`); }
    if (structure.trend === 'BULLISH') { score++; bullishSignals.push('Bullish market structure'); }
    if (structure.last_bos?.type === 'bullish_bos') { score++; bullishSignals.push('Recent bullish BOS'); }
    if (premiumDiscount?.current_zone === 'discount') { score++; bullishSignals.push('Price in discount zone'); }
    const strongDemand = supplyDemand.filter(sd => sd.type === 'demand' && sd.strength === 'strong');
    if (strongDemand.length > 0) { score++; bullishSignals.push('Strong demand zone nearby'); }
    const confirmedBearTraps = bearTraps.filter(t => t.confirmed);
    if (confirmedBearTraps.length > 0) { score++; bullishSignals.push('Bear trap confirmed'); }
    const eqlPools = pools.filter(p => p.type === 'EQL' && p.distance_from_current_pct < 2);
    if (eqlPools.length > 0) { score++; bullishSignals.push('Equal lows (liquidity) nearby'); }
    const bullSweeps = sweeps.filter(s => s.type === 'sweep_low' && s.reversal_confirmed);
    if (bullSweeps.length > 0) { score++; bullishSignals.push('Bullish sweep recovery'); }
    if (delta.net_bias === 'buying') { score++; bullishSignals.push('Net buying pressure (delta)'); }

    // Bearish signals
    const unmitigatedBearOB = orderBlocks.filter(ob => ob.type === 'bearish' && !ob.mitigated);
    if (unmitigatedBearOB.length > 0) { score--; bearishSignals.push(`${unmitigatedBearOB.length} bearish order block(s)`); }
    const unfilledBearFVG = fvgs.filter(f => f.type === 'bearish' && !f.filled);
    if (unfilledBearFVG.length > 0) { score--; bearishSignals.push(`${unfilledBearFVG.length} unfilled bearish FVG(s)`); }
    if (structure.trend === 'BEARISH') { score--; bearishSignals.push('Bearish market structure'); }
    if (structure.last_bos?.type === 'bearish_bos') { score--; bearishSignals.push('Recent bearish BOS'); }
    if (premiumDiscount?.current_zone === 'premium') { score--; bearishSignals.push('Price in premium zone'); }
    const strongSupply = supplyDemand.filter(sd => sd.type === 'supply' && sd.strength === 'strong');
    if (strongSupply.length > 0) { score--; bearishSignals.push('Strong supply zone nearby'); }
    const confirmedBullTraps = bullTraps.filter(t => t.confirmed);
    if (confirmedBullTraps.length > 0) { score--; bearishSignals.push('Bull trap confirmed'); }
    const eqhPools = pools.filter(p => p.type === 'EQH' && p.distance_from_current_pct < 2);
    if (eqhPools.length > 0) { score--; bearishSignals.push('Equal highs (liquidity) nearby'); }
    const bearSweeps = sweeps.filter(s => s.type === 'sweep_high' && s.reversal_confirmed);
    if (bearSweeps.length > 0) { score--; bearishSignals.push('Bearish sweep recovery'); }
    if (delta.net_bias === 'selling') { score--; bearishSignals.push('Net selling pressure (delta)'); }

    // Divergence warnings
    if (delta.divergence) {
      warnings.push(`Delta divergence detected: ${delta.divergence_type.replace('_', ' ')}`);
    }
    if (bullishSignals.length > 3 && bearishSignals.length > 3) {
      warnings.push('Mixed signals — wait for clearer setup');
    }

    score = Math.max(-10, Math.min(10, score));
    const direction: 'LONG' | 'SHORT' | 'NEUTRAL' = score >= 3 ? 'LONG' : score <= -3 ? 'SHORT' : 'NEUTRAL';
    const confidence: 'HIGH' | 'MEDIUM' | 'LOW' = Math.abs(score) >= 6 ? 'HIGH' : Math.abs(score) >= 3 ? 'MEDIUM' : 'LOW';

    // Calculate entry, SL, TP
    let entryTop = currentPrice, entryBottom = currentPrice;
    let sl = currentPrice;
    const atr = this.calculateATR(highs, lows, closes, 14);

    if (direction === 'LONG') {
      const nearestDemand = strongDemand[0];
      if (nearestDemand) {
        entryTop = nearestDemand.top;
        entryBottom = nearestDemand.bottom;
      } else if (ote) {
        entryTop = ote.ote_high;
        entryBottom = ote.ote_low;
      }
      sl = rp(entryBottom - atr * 1.5);
    } else if (direction === 'SHORT') {
      const nearestSupply = strongSupply[0];
      if (nearestSupply) {
        entryTop = nearestSupply.top;
        entryBottom = nearestSupply.bottom;
      } else if (ote) {
        entryTop = ote.ote_high;
        entryBottom = ote.ote_low;
      }
      sl = rp(entryTop + atr * 1.5);
    }

    const entryMid = (entryTop + entryBottom) / 2;
    const risk = Math.abs(entryMid - sl);
    const tp1 = rp(direction === 'LONG' ? entryMid + risk : entryMid - risk);
    const tp2 = rp(direction === 'LONG' ? entryMid + risk * 2 : entryMid - risk * 2);
    const tp3 = rp(direction === 'LONG' ? entryMid + risk * 3 : entryMid - risk * 3);
    const rr = risk > 0 ? Math.round((Math.abs(tp2 - entryMid) / risk) * 10) / 10 : 0;

    const keySignals = [...(score > 0 ? bullishSignals : bearishSignals)].slice(0, 5);

    const decision: TradeDecision = {
      direction, confluence_score: score, confidence,
      entry_zone: { price_top: rp(entryTop), price_bottom: rp(entryBottom) },
      stop_loss: sl, take_profit_1: tp1, take_profit_2: tp2, take_profit_3: tp3,
      risk_reward: rr,
      invalidation: direction === 'LONG'
        ? `Setup invalid if price closes below ${rp(sl)}`
        : direction === 'SHORT'
          ? `Setup invalid if price closes above ${rp(sl)}`
          : 'No active setup',
      key_signals: keySignals,
      warnings,
    };

    const narrative = this.generateNarrative(decision, structure, premiumDiscount, pools, sweeps, orderBlocks, currentPrice, symbol);

    return {
      timestamp: Date.now(),
      symbol, timeframe,
      decision, narrative,
      ict: { orderBlocks, fvgs, breakers, ote, killZones, sweeps },
      smc: { structure, premiumDiscount, supplyDemand, imbalances, patterns },
      sr: { swingLevels, keyLevels, psychLevels, trendLines },
      trap: { bullTraps, bearTraps, fakeouts, stopHunts, liquidityGrabs },
      liquidity: { pools, buySellLiquidity, voids, delta },
    };
  }

  private calculateATR(highs: number[], lows: number[], closes: number[], period = 14): number {
    const len = closes.length;
    if (len < 2) return 0;
    let sum = 0;
    const start = Math.max(1, len - period);
    for (let i = start; i < len; i++) {
      const tr = Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));
      sum += tr;
    }
    return sum / (len - start);
  }

  private generateNarrative(
    decision: TradeDecision, structure: any, pd: any, pools: any[],
    sweeps: any[], obs: any[], currentPrice: number, symbol: string
  ): string {
    const parts: string[] = [];
    parts.push(`${symbol} Analysis:`);

    // Structure
    parts.push(`Market structure is ${structure.trend.toLowerCase()}.`);

    // Premium/Discount
    if (pd) {
      parts.push(`Price is currently in the ${pd.current_zone} zone (equilibrium at ${roundPrice(pd.equilibrium, 2)}).`);
    }

    // Key signals
    if (decision.key_signals.length > 0) {
      parts.push(`Key confluences: ${decision.key_signals.join(', ')}.`);
    }

    // Decision
    if (decision.direction !== 'NEUTRAL') {
      parts.push(`A ${decision.direction} trade is favored with ${decision.confidence} confidence (score: ${decision.confluence_score}/10).`);
      parts.push(`Entry zone: ${decision.entry_zone.price_bottom} - ${decision.entry_zone.price_top}.`);
      parts.push(`Stop loss: ${decision.stop_loss}. Targets: TP1 ${decision.take_profit_1}, TP2 ${decision.take_profit_2}, TP3 ${decision.take_profit_3} (${decision.risk_reward}R).`);
    } else {
      parts.push('No clear directional bias — wait for stronger confluence before entering.');
    }

    if (decision.warnings.length > 0) {
      parts.push(`⚠️ ${decision.warnings.join('. ')}`);
    }

    return parts.join(' ');
  }
}
