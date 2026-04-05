import type { OrderBlock, FairValueGap, BreakerBlock, OTEResult, KillZone, InducementSweep } from './types';
import { findSwingHighs, findSwingLows } from './helpers';

export class ICTAnalyzer {
  detectOrderBlocks(highs: number[], lows: number[], opens: number[], closes: number[]): OrderBlock[] {
    const blocks: OrderBlock[] = [];
    const len = closes.length;
    if (len < 5) return blocks;

    for (let i = 1; i < len - 3; i++) {
      const isBearishCandle = closes[i] < opens[i];
      const isBullishCandle = closes[i] > opens[i];

      // Bullish OB: last down candle before 3+ up candles
      if (isBearishCandle) {
        let upCount = 0;
        for (let j = i + 1; j < Math.min(i + 5, len); j++) {
          if (closes[j] > opens[j]) upCount++;
          else break;
        }
        if (upCount >= 3) {
          const moveSize = closes[i + upCount] - closes[i];
          const avgBody = closes.slice(Math.max(0, i - 10), i).reduce((s, c, idx) =>
            s + Math.abs(c - opens[Math.max(0, i - 10) + idx]), 0) / 10 || 1;
          const strength = Math.min(10, Math.round((moveSize / avgBody) * 2));
          const top = Math.max(opens[i], closes[i]);
          const bottom = Math.min(opens[i], closes[i]);
          // Check if mitigated (price returned to the zone)
          let mitigated = false;
          for (let k = i + upCount + 1; k < len; k++) {
            if (lows[k] <= top) { mitigated = true; break; }
          }
          blocks.push({ type: 'bullish', top, bottom, index: i, strength: Math.max(1, strength), mitigated });
        }
      }

      // Bearish OB: last up candle before 3+ down candles
      if (isBullishCandle) {
        let downCount = 0;
        for (let j = i + 1; j < Math.min(i + 5, len); j++) {
          if (closes[j] < opens[j]) downCount++;
          else break;
        }
        if (downCount >= 3) {
          const moveSize = closes[i] - closes[i + downCount];
          const avgBody = closes.slice(Math.max(0, i - 10), i).reduce((s, c, idx) =>
            s + Math.abs(c - opens[Math.max(0, i - 10) + idx]), 0) / 10 || 1;
          const strength = Math.min(10, Math.round((moveSize / avgBody) * 2));
          const top = Math.max(opens[i], closes[i]);
          const bottom = Math.min(opens[i], closes[i]);
          let mitigated = false;
          for (let k = i + downCount + 1; k < len; k++) {
            if (highs[k] >= bottom) { mitigated = true; break; }
          }
          blocks.push({ type: 'bearish', top, bottom, index: i, strength: Math.max(1, strength), mitigated });
        }
      }
    }
    return blocks;
  }

  detectFairValueGaps(highs: number[], lows: number[], closes: number[]): FairValueGap[] {
    const gaps: FairValueGap[] = [];
    const len = highs.length;
    if (len < 3) return gaps;

    for (let i = 2; i < len; i++) {
      // Bullish FVG: gap up — candle i low > candle i-2 high
      if (lows[i] > highs[i - 2]) {
        const top = lows[i];
        const bottom = highs[i - 2];
        let filled = false;
        for (let k = i + 1; k < len; k++) {
          if (lows[k] <= bottom) { filled = true; break; }
        }
        gaps.push({ type: 'bullish', top, bottom, index: i, filled });
      }
      // Bearish FVG: gap down — candle i high < candle i-2 low
      if (highs[i] < lows[i - 2]) {
        const top = lows[i - 2];
        const bottom = highs[i];
        let filled = false;
        for (let k = i + 1; k < len; k++) {
          if (highs[k] >= top) { filled = true; break; }
        }
        gaps.push({ type: 'bearish', top, bottom, index: i, filled });
      }
    }
    return gaps;
  }

  detectBreakersAndMitigation(orderBlocks: OrderBlock[], closes: number[]): BreakerBlock[] {
    const breakers: BreakerBlock[] = [];
    for (const ob of orderBlocks) {
      if (ob.type === 'bearish' && ob.mitigated) {
        // Bearish OB broken to downside, now may act as support
        for (let i = ob.index + 1; i < closes.length; i++) {
          if (closes[i] < ob.bottom) {
            // Broken — check if price comes back up to use it as resistance
            for (let j = i + 1; j < closes.length; j++) {
              if (closes[j] >= ob.bottom && closes[j] <= ob.top) {
                breakers.push({ type: 'bullish_breaker', zone: { top: ob.top, bottom: ob.bottom }, index: j });
                break;
              }
            }
            break;
          }
        }
      }
      if (ob.type === 'bullish' && ob.mitigated) {
        for (let i = ob.index + 1; i < closes.length; i++) {
          if (closes[i] > ob.top) {
            for (let j = i + 1; j < closes.length; j++) {
              if (closes[j] <= ob.top && closes[j] >= ob.bottom) {
                breakers.push({ type: 'bearish_breaker', zone: { top: ob.top, bottom: ob.bottom }, index: j });
                break;
              }
            }
            break;
          }
        }
      }
    }
    return breakers;
  }

  detectOptimalTradeEntry(highs: number[], lows: number[], closes: number[], lookback = 40): OTEResult | null {
    const len = closes.length;
    if (len < 10) return null;
    const start = Math.max(0, len - lookback);
    const slice_highs = highs.slice(start);
    const slice_lows = lows.slice(start);

    let swingHigh = -Infinity, swingLow = Infinity;
    let hiIdx = 0, loIdx = 0;
    for (let i = 0; i < slice_highs.length; i++) {
      if (slice_highs[i] > swingHigh) { swingHigh = slice_highs[i]; hiIdx = i; }
      if (slice_lows[i] < swingLow) { swingLow = slice_lows[i]; loIdx = i; }
    }

    const range = swingHigh - swingLow;
    if (range <= 0) return null;

    // Determine direction — if swing high came after swing low, trend is up (fib from low to high)
    const isUpSwing = hiIdx > loIdx;
    const fib618 = isUpSwing ? swingHigh - range * 0.618 : swingLow + range * 0.618;
    const fib705 = isUpSwing ? swingHigh - range * 0.705 : swingLow + range * 0.705;
    const fib79 = isUpSwing ? swingHigh - range * 0.79 : swingLow + range * 0.79;

    return {
      ote_low: Math.min(fib618, fib79),
      ote_mid: fib705,
      ote_high: Math.max(fib618, fib79),
      swing_high: swingHigh,
      swing_low: swingLow,
    };
  }

  detectKillZones(timestamps: number[]): KillZone[] {
    const zones: { name: string; startH: number; endH: number; start_utc: string; end_utc: string }[] = [
      { name: 'Asian Kill Zone', startH: 20, endH: 24, start_utc: '20:00', end_utc: '00:00' },
      { name: 'London Kill Zone', startH: 2, endH: 5, start_utc: '02:00', end_utc: '05:00' },
      { name: 'New York Kill Zone', startH: 7, endH: 10, start_utc: '07:00', end_utc: '10:00' },
      { name: 'London Close', startH: 10, endH: 12, start_utc: '10:00', end_utc: '12:00' },
    ];

    const now = new Date();
    const currentHour = now.getUTCHours();

    return zones.map(z => {
      const candles: number[] = [];
      for (let i = 0; i < timestamps.length; i++) {
        const h = new Date(timestamps[i]).getUTCHours();
        if (z.startH <= z.endH) {
          if (h >= z.startH && h < z.endH) candles.push(i);
        } else {
          if (h >= z.startH || h < z.endH) candles.push(i);
        }
      }
      let isActive = false;
      if (z.startH <= z.endH) {
        isActive = currentHour >= z.startH && currentHour < z.endH;
      } else {
        isActive = currentHour >= z.startH || currentHour < z.endH;
      }
      return { name: z.name, start_utc: z.start_utc, end_utc: z.end_utc, isActive, candles_in_zone: candles };
    });
  }

  detectInducementAndSweep(highs: number[], lows: number[], closes: number[]): InducementSweep[] {
    const sweeps: InducementSweep[] = [];
    const swingHighs = findSwingHighs(highs, 3);
    const swingLows = findSwingLows(lows, 3);

    for (const sh of swingHighs) {
      for (let i = sh.index + 1; i < highs.length; i++) {
        if (highs[i] > sh.price && closes[i] < sh.price) {
          sweeps.push({
            type: 'sweep_high',
            price: highs[i],
            index: i,
            reversal_confirmed: i + 1 < closes.length ? closes[i + 1] < closes[i] : false,
          });
          break;
        }
      }
    }

    for (const sl of swingLows) {
      for (let i = sl.index + 1; i < lows.length; i++) {
        if (lows[i] < sl.price && closes[i] > sl.price) {
          sweeps.push({
            type: 'sweep_low',
            price: lows[i],
            index: i,
            reversal_confirmed: i + 1 < closes.length ? closes[i + 1] > closes[i] : false,
          });
          break;
        }
      }
    }
    return sweeps;
  }
}
