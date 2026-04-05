import type { SwingLevel, KeyLevelsResult, KeyLevel, PsychologicalLevel, TrendLine } from './types';
import { findSwingHighs, findSwingLows, pricesNear, inferInstrumentType } from './helpers';

export class SRAnalyzer {
  detectSwingLevels(highs: number[], lows: number[], closes: number[], lookback = 5): SwingLevel[] {
    const levels: SwingLevel[] = [];
    const len = highs.length;
    const swingHighs = findSwingHighs(highs, lookback);
    const swingLows = findSwingLows(lows, lookback);

    for (const sh of swingHighs) {
      let touches = 0;
      for (let j = 0; j < len; j++) {
        if (j === sh.index) continue;
        if (pricesNear(highs[j], sh.price, 0.15)) touches++;
      }
      const recency = (sh.index / len) * 5; // 0-5 recency score
      const strength = Math.min(10, Math.round(touches * 2 + recency));
      // Check if flipped (resistance became support)
      let flipped = false;
      for (let k = sh.index + 1; k < len; k++) {
        if (closes[k] > sh.price) {
          for (let m = k + 1; m < len; m++) {
            if (lows[m] <= sh.price * 1.001 && lows[m] >= sh.price * 0.999 && closes[m] > sh.price) {
              flipped = true; break;
            }
          }
          break;
        }
      }
      levels.push({ type: 'high', price: sh.price, index: sh.index, touches, strength: Math.max(1, strength), flipped });
    }

    for (const sl of swingLows) {
      let touches = 0;
      for (let j = 0; j < len; j++) {
        if (j === sl.index) continue;
        if (pricesNear(lows[j], sl.price, 0.15)) touches++;
      }
      const recency = (sl.index / len) * 5;
      const strength = Math.min(10, Math.round(touches * 2 + recency));
      let flipped = false;
      for (let k = sl.index + 1; k < len; k++) {
        if (closes[k] < sl.price) {
          for (let m = k + 1; m < len; m++) {
            if (highs[m] >= sl.price * 0.999 && highs[m] <= sl.price * 1.001 && closes[m] < sl.price) {
              flipped = true; break;
            }
          }
          break;
        }
      }
      levels.push({ type: 'low', price: sl.price, index: sl.index, touches, strength: Math.max(1, strength), flipped });
    }

    return levels.sort((a, b) => b.strength - a.strength);
  }

  detectKeyLevels(swingLevels: SwingLevel[], closes: number[], currentPrice: number): KeyLevelsResult {
    // Cluster nearby levels
    const clusters: { price: number; touches: number; strength: number; flipped: boolean; indices: number[] }[] = [];
    const used = new Set<number>();

    for (let i = 0; i < swingLevels.length; i++) {
      if (used.has(i)) continue;
      const cluster = { price: swingLevels[i].price, touches: swingLevels[i].touches, strength: swingLevels[i].strength, flipped: swingLevels[i].flipped, indices: [i] };
      for (let j = i + 1; j < swingLevels.length; j++) {
        if (used.has(j)) continue;
        if (pricesNear(swingLevels[i].price, swingLevels[j].price, 0.3)) {
          cluster.touches += swingLevels[j].touches;
          cluster.strength = Math.max(cluster.strength, swingLevels[j].strength);
          cluster.flipped = cluster.flipped || swingLevels[j].flipped;
          cluster.indices.push(j);
          used.add(j);
        }
      }
      // Average the price
      cluster.price = cluster.indices.reduce((s, idx) => s + swingLevels[idx].price, 0) / cluster.indices.length;
      clusters.push(cluster);
      used.add(i);
    }

    const resistances: KeyLevel[] = [];
    const supports: KeyLevel[] = [];

    for (const c of clusters) {
      const distPct = ((c.price - currentPrice) / currentPrice) * 100;
      const type: 'major' | 'minor' | 'flipped' = c.flipped ? 'flipped' : c.touches >= 3 ? 'major' : 'minor';
      const kl: KeyLevel = {
        price: c.price, type, classification: c.price >= currentPrice ? 'resistance' : 'support',
        touches: c.touches, strength: c.strength, distance_pct: Math.abs(distPct),
      };
      if (c.price >= currentPrice) resistances.push(kl);
      else supports.push(kl);
    }

    resistances.sort((a, b) => a.price - b.price);
    supports.sort((a, b) => b.price - a.price);

    return {
      resistances,
      supports,
      nearest_resistance: resistances[0] || null,
      nearest_support: supports[0] || null,
      inside_range: resistances.length > 0 && supports.length > 0 &&
        (resistances[0].distance_pct < 1 && supports[0].distance_pct < 1),
    };
  }

  detectPsychologicalLevels(closes: number[], symbol: string): PsychologicalLevel[] {
    const levels: PsychologicalLevel[] = [];
    if (closes.length === 0) return levels;
    const currentPrice = closes[closes.length - 1];
    const instrumentType = inferInstrumentType(symbol);

    let increment: number;
    switch (instrumentType) {
      case 'forex': increment = 0.005; break;
      case 'crypto': increment = currentPrice > 10000 ? 1000 : currentPrice > 100 ? 50 : 1; break;
      case 'index': increment = 50; break;
      case 'commodity': increment = currentPrice > 1000 ? 50 : 10; break;
      default: increment = currentPrice > 100 ? 10 : 5;
    }

    const range = currentPrice * 0.05; // 5% range around current price
    const start = Math.floor((currentPrice - range) / increment) * increment;
    const end = currentPrice + range;

    for (let lvl = start; lvl <= end; lvl += increment) {
      if (lvl <= 0) continue;
      const distPct = Math.abs((lvl - currentPrice) / currentPrice) * 100;
      levels.push({ level: lvl, distance_pct: distPct, type: 'round_number' });
    }
    return levels.sort((a, b) => a.distance_pct - b.distance_pct);
  }

  detectTrendLines(highs: number[], lows: number[], closes: number[]): TrendLine[] {
    const lines: TrendLine[] = [];
    const len = highs.length;
    if (len < 10) return lines;

    const swingLows = findSwingLows(lows, 3);
    const swingHighs = findSwingHighs(highs, 3);

    // Ascending support from swing lows
    if (swingLows.length >= 3) {
      const recent = swingLows.slice(-5);
      for (let i = 0; i < recent.length - 2; i++) {
        const p1 = recent[i];
        const p2 = recent[i + 1];
        if (p2.price > p1.price) {
          const slope = (p2.price - p1.price) / (p2.index - p1.index);
          if (slope > 0) {
            const currentValue = p1.price + slope * (len - 1 - p1.index);
            const broken = closes[len - 1] < currentValue;
            let touches = 2;
            for (let k = i + 2; k < recent.length; k++) {
              const expected = p1.price + slope * (recent[k].index - p1.index);
              if (pricesNear(recent[k].price, expected, 0.5)) touches++;
            }
            lines.push({
              type: 'support', points: [{ index: p1.index, price: p1.price }, { index: p2.index, price: p2.price }],
              slope, current_value: currentValue, broken, touches,
            });
          }
        }
      }
    }

    // Descending resistance from swing highs
    if (swingHighs.length >= 3) {
      const recent = swingHighs.slice(-5);
      for (let i = 0; i < recent.length - 2; i++) {
        const p1 = recent[i];
        const p2 = recent[i + 1];
        if (p2.price < p1.price) {
          const slope = (p2.price - p1.price) / (p2.index - p1.index);
          if (slope < 0) {
            const currentValue = p1.price + slope * (len - 1 - p1.index);
            const broken = closes[len - 1] > currentValue;
            let touches = 2;
            for (let k = i + 2; k < recent.length; k++) {
              const expected = p1.price + slope * (recent[k].index - p1.index);
              if (pricesNear(recent[k].price, expected, 0.5)) touches++;
            }
            lines.push({
              type: 'resistance', points: [{ index: p1.index, price: p1.price }, { index: p2.index, price: p2.price }],
              slope, current_value: currentValue, broken, touches,
            });
          }
        }
      }
    }

    return lines;
  }
}
