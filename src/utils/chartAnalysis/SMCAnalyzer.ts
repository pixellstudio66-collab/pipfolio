import type {
  MarketStructure, StructurePoint, BOSEvent, CHoCHEvent,
  PremiumDiscountZone, SupplyDemandZone, Imbalance, InstitutionalPattern
} from './types';
import { findSwingHighs, findSwingLows, avg, pctChange } from './helpers';

export class SMCAnalyzer {
  detectMarketStructure(highs: number[], lows: number[], closes: number[]): MarketStructure {
    const swingHighs = findSwingHighs(highs, 3);
    const swingLows = findSwingLows(lows, 3);
    const points: StructurePoint[] = [];
    const bosEvents: BOSEvent[] = [];
    const chochEvents: CHoCHEvent[] = [];

    // Merge and sort by index
    const allSwings = [
      ...swingHighs.map(s => ({ ...s, isHigh: true })),
      ...swingLows.map(s => ({ ...s, isHigh: false })),
    ].sort((a, b) => a.index - b.index);

    let lastHigh: number | null = null;
    let lastLow: number | null = null;
    let prevTrend: 'up' | 'down' | null = null;

    for (const swing of allSwings) {
      if (swing.isHigh) {
        if (lastHigh !== null) {
          const type = swing.price > lastHigh ? 'HH' : 'LH';
          points.push({ type: type as 'HH' | 'LH', price: swing.price, index: swing.index });

          if (type === 'HH' && prevTrend === 'up') {
            bosEvents.push({ type: 'bullish_bos', price: swing.price, index: swing.index, broken_level: lastHigh });
          }
          if (type === 'LH' && prevTrend === 'up') {
            chochEvents.push({ type: 'bearish_choch', price: swing.price, index: swing.index, broken_level: lastHigh });
          }
        }
        lastHigh = swing.price;
      } else {
        if (lastLow !== null) {
          const type = swing.price > lastLow ? 'HL' : 'LL';
          points.push({ type: type as 'HL' | 'LL', price: swing.price, index: swing.index });

          if (type === 'LL' && prevTrend === 'down') {
            bosEvents.push({ type: 'bearish_bos', price: swing.price, index: swing.index, broken_level: lastLow });
          }
          if (type === 'HL' && prevTrend === 'down') {
            chochEvents.push({ type: 'bullish_choch', price: swing.price, index: swing.index, broken_level: lastLow });
          }
        }
        lastLow = swing.price;
      }

      // Infer trend
      const recentPts = points.slice(-4);
      const hhCount = recentPts.filter(p => p.type === 'HH' || p.type === 'HL').length;
      const llCount = recentPts.filter(p => p.type === 'LL' || p.type === 'LH').length;
      if (hhCount > llCount) prevTrend = 'up';
      else if (llCount > hhCount) prevTrend = 'down';
    }

    // Determine overall trend from recent points
    const last6 = points.slice(-6);
    const bullishCount = last6.filter(p => p.type === 'HH' || p.type === 'HL').length;
    const bearishCount = last6.filter(p => p.type === 'LL' || p.type === 'LH').length;
    let trend: 'BULLISH' | 'BEARISH' | 'RANGING' = 'RANGING';
    if (bullishCount >= 4) trend = 'BULLISH';
    else if (bearishCount >= 4) trend = 'BEARISH';

    return {
      trend,
      structure_points: points,
      bos_events: bosEvents,
      choch_events: chochEvents,
      last_bos: bosEvents.length > 0 ? bosEvents[bosEvents.length - 1] : null,
      last_choch: chochEvents.length > 0 ? chochEvents[chochEvents.length - 1] : null,
    };
  }

  detectPremiumDiscountZones(swing_high: number, swing_low: number, current_price: number): PremiumDiscountZone {
    const equilibrium = (swing_high + swing_low) / 2;
    const range = swing_high - swing_low;
    let zone: 'premium' | 'discount' | 'equilibrium' = 'equilibrium';
    if (current_price > equilibrium + range * 0.05) zone = 'premium';
    else if (current_price < equilibrium - range * 0.05) zone = 'discount';

    return {
      equilibrium,
      premium_start: equilibrium,
      discount_end: equilibrium,
      current_zone: zone,
      bias: zone === 'discount' ? 'buy' : zone === 'premium' ? 'sell' : 'buy',
    };
  }

  detectSupplyDemandZones(highs: number[], lows: number[], opens: number[], closes: number[], volumes: number[]): SupplyDemandZone[] {
    const zones: SupplyDemandZone[] = [];
    const len = closes.length;
    if (len < 8) return zones;

    const avgVol = avg(volumes);
    const avgBody = avg(closes.map((c, i) => Math.abs(c - opens[i])));

    for (let i = 3; i < len - 3; i++) {
      // Check for consolidation (tight range over 3-5 candles)
      const consRange = Math.max(...highs.slice(i - 3, i)) - Math.min(...lows.slice(i - 3, i));
      const consAvgBody = avg(closes.slice(i - 3, i).map((c, idx) => Math.abs(c - opens[i - 3 + idx])));

      if (consAvgBody < avgBody * 0.7) {
        // Check for explosive move after consolidation
        let upMove = 0, downMove = 0;
        for (let j = i; j < Math.min(i + 4, len); j++) {
          if (closes[j] > opens[j]) upMove += closes[j] - opens[j];
          else downMove += opens[j] - closes[j];
        }

        const zoneTop = Math.max(...highs.slice(i - 3, i));
        const zoneBottom = Math.min(...lows.slice(i - 3, i));

        if (upMove > avgBody * 3) {
          // Demand zone
          let touches = 0;
          for (let k = i + 4; k < len; k++) {
            if (lows[k] <= zoneTop && lows[k] >= zoneBottom) touches++;
          }
          zones.push({
            type: 'demand',
            top: zoneTop,
            bottom: zoneBottom,
            strength: touches === 0 ? 'strong' : touches <= 2 ? 'weak' : 'broken',
            touches,
            index: i,
          });
        }

        if (downMove > avgBody * 3) {
          let touches = 0;
          for (let k = i + 4; k < len; k++) {
            if (highs[k] >= zoneBottom && highs[k] <= zoneTop) touches++;
          }
          zones.push({
            type: 'supply',
            top: zoneTop,
            bottom: zoneBottom,
            strength: touches === 0 ? 'strong' : touches <= 2 ? 'weak' : 'broken',
            touches,
            index: i,
          });
        }
      }
    }
    return zones;
  }

  detectImbalances(highs: number[], lows: number[], closes: number[]): Imbalance[] {
    const imbalances: Imbalance[] = [];
    for (let i = 2; i < highs.length; i++) {
      if (lows[i] > highs[i - 2]) {
        const top = lows[i];
        const bottom = highs[i - 2];
        let filled = 0;
        for (let k = i + 1; k < closes.length; k++) {
          if (lows[k] <= top) {
            const penetration = top - Math.max(lows[k], bottom);
            filled = Math.min(100, (penetration / (top - bottom)) * 100);
            if (filled >= 100) break;
          }
        }
        imbalances.push({ type: 'bullish_imbalance', top, bottom, fill_percent: Math.round(filled), index: i });
      }
      if (highs[i] < lows[i - 2]) {
        const top = lows[i - 2];
        const bottom = highs[i];
        let filled = 0;
        for (let k = i + 1; k < closes.length; k++) {
          if (highs[k] >= bottom) {
            const penetration = Math.min(highs[k], top) - bottom;
            filled = Math.min(100, (penetration / (top - bottom)) * 100);
            if (filled >= 100) break;
          }
        }
        imbalances.push({ type: 'bearish_imbalance', top, bottom, fill_percent: Math.round(filled), index: i });
      }
    }
    return imbalances;
  }

  detectInstitutionalCandlePatterns(opens: number[], highs: number[], lows: number[], closes: number[], volumes: number[], timestamps: number[]): InstitutionalPattern[] {
    const patterns: InstitutionalPattern[] = [];
    const len = closes.length;
    if (len < 10) return patterns;

    const avgBody = avg(closes.map((c, i) => Math.abs(c - opens[i])));
    const avgVol = avg(volumes);

    for (let i = 5; i < len; i++) {
      const hour = new Date(timestamps[i]).getUTCHours();
      const body = closes[i] - opens[i];
      const absBody = Math.abs(body);
      const upperWick = highs[i] - Math.max(opens[i], closes[i]);
      const lowerWick = Math.min(opens[i], closes[i]) - lows[i];

      // Judas Swing: false move at session open then reversal
      if ((hour >= 7 && hour <= 8) || (hour >= 2 && hour <= 3)) {
        if (absBody > avgBody * 1.5 && i + 1 < len) {
          const nextBody = closes[i + 1] - opens[i + 1];
          if ((body > 0 && nextBody < 0 && Math.abs(nextBody) > absBody * 0.5) ||
              (body < 0 && nextBody > 0 && Math.abs(nextBody) > absBody * 0.5)) {
            patterns.push({
              pattern: 'JUDAS SWING',
              description: `False ${body > 0 ? 'bullish' : 'bearish'} move at session open, followed by reversal`,
              index: i,
              bias: body > 0 ? 'bearish' : 'bullish',
              confidence: Math.min(10, Math.round((Math.abs(nextBody) / absBody) * 7)),
            });
          }
        }
      }

      // Silver Bullet: sweep during kill zone then reversal into FVG
      if ((hour >= 7 && hour <= 10) || (hour >= 2 && hour <= 5)) {
        const prevHigh = Math.max(...highs.slice(Math.max(0, i - 5), i));
        const prevLow = Math.min(...lows.slice(Math.max(0, i - 5), i));
        if (highs[i] > prevHigh && closes[i] < opens[i] && absBody > avgBody) {
          patterns.push({
            pattern: 'SILVER BULLET',
            description: 'High sweep during kill zone with bearish reversal',
            index: i, bias: 'bearish', confidence: 7,
          });
        }
        if (lows[i] < prevLow && closes[i] > opens[i] && absBody > avgBody) {
          patterns.push({
            pattern: 'SILVER BULLET',
            description: 'Low sweep during kill zone with bullish reversal',
            index: i, bias: 'bullish', confidence: 7,
          });
        }
      }
    }
    return patterns;
  }
}
