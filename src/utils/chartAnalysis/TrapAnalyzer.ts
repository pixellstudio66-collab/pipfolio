import type { TrapSignal, FakeoutSignal, StopHuntSignal, LiquidityGrab, SwingLevel } from './types';
import { avg } from './helpers';

export class TrapAnalyzer {
  detectBullTrap(highs: number[], closes: number[], opens: number[], resistanceLevels: number[]): TrapSignal[] {
    const traps: TrapSignal[] = [];
    const len = closes.length;

    for (const res of resistanceLevels) {
      for (let i = 1; i < len - 1; i++) {
        // Price breaks above resistance
        if (highs[i] > res && closes[i] > res) {
          // Check next 1-3 candles for reversal back below
          let confirmed = false;
          let trapIdx = i;
          for (let j = i + 1; j < Math.min(i + 4, len); j++) {
            if (closes[j] < res) {
              confirmed = true;
              trapIdx = j;
              break;
            }
          }
          if (confirmed) {
            const reverseBody = Math.abs(closes[trapIdx] - opens[trapIdx]);
            const avgBody = avg(closes.slice(Math.max(0, i - 10), i).map((c, idx) =>
              Math.abs(c - opens[Math.max(0, i - 10) + idx])));
            const confidence = reverseBody > avgBody * 1.5 ? 'HIGH' : reverseBody > avgBody ? 'MEDIUM' : 'LOW';
            traps.push({
              type: 'bull_trap', breakout_price: highs[i],
              trap_price: closes[trapIdx], index: i, confirmed, confidence,
            });
          }
        }
      }
    }
    return traps;
  }

  detectBearTrap(lows: number[], closes: number[], opens: number[], supportLevels: number[]): TrapSignal[] {
    const traps: TrapSignal[] = [];
    const len = closes.length;

    for (const sup of supportLevels) {
      for (let i = 1; i < len - 1; i++) {
        if (lows[i] < sup && closes[i] < sup) {
          let confirmed = false;
          let trapIdx = i;
          for (let j = i + 1; j < Math.min(i + 4, len); j++) {
            if (closes[j] > sup) {
              confirmed = true;
              trapIdx = j;
              break;
            }
          }
          if (confirmed) {
            const reverseBody = Math.abs(closes[trapIdx] - opens[trapIdx]);
            const avgBody = avg(closes.slice(Math.max(0, i - 10), i).map((c, idx) =>
              Math.abs(c - opens[Math.max(0, i - 10) + idx])));
            const confidence = reverseBody > avgBody * 1.5 ? 'HIGH' : reverseBody > avgBody ? 'MEDIUM' : 'LOW';
            traps.push({
              type: 'bear_trap', breakout_price: lows[i],
              trap_price: closes[trapIdx], index: i, confirmed, confidence,
            });
          }
        }
      }
    }
    return traps;
  }

  detectFakeout(highs: number[], lows: number[], opens: number[], closes: number[], srLevels: number[]): FakeoutSignal[] {
    const fakeouts: FakeoutSignal[] = [];
    const len = closes.length;

    for (const level of srLevels) {
      for (let i = 0; i < len; i++) {
        const body = Math.abs(closes[i] - opens[i]);
        const totalRange = highs[i] - lows[i];
        if (totalRange === 0) continue;
        const bodyPct = (body / totalRange) * 100;
        const upperWick = highs[i] - Math.max(opens[i], closes[i]);
        const lowerWick = Math.min(opens[i], closes[i]) - lows[i];

        // Fakeout above
        if (highs[i] > level && closes[i] < level && opens[i] < level) {
          const wickPct = (upperWick / totalRange) * 100;
          if (wickPct > 40 && bodyPct < 40) {
            fakeouts.push({
              type: 'fakeout_high', wick_size_pct: wickPct,
              body_size_pct: bodyPct, level_tested: level, index: i,
            });
          }
        }
        // Fakeout below
        if (lows[i] < level && closes[i] > level && opens[i] > level) {
          const wickPct = (lowerWick / totalRange) * 100;
          if (wickPct > 40 && bodyPct < 40) {
            fakeouts.push({
              type: 'fakeout_low', wick_size_pct: wickPct,
              body_size_pct: bodyPct, level_tested: level, index: i,
            });
          }
        }
      }
    }
    return fakeouts;
  }

  detectStopHunt(highs: number[], lows: number[], closes: number[], swingLevels: SwingLevel[]): StopHuntSignal[] {
    const hunts: StopHuntSignal[] = [];
    const len = closes.length;

    for (const sl of swingLevels) {
      if (sl.type === 'low') {
        for (let i = sl.index + 1; i < len; i++) {
          const exceedance = sl.price - lows[i];
          const range = highs[i] - lows[i];
          if (exceedance > 0 && exceedance < range * 0.3 && closes[i] > sl.price) {
            const recovery = i + 1 < len && closes[i + 1] > closes[i] ? 1 : 2;
            hunts.push({
              type: 'hunt_below_low', hunt_price: lows[i],
              swing_level: sl.price, recovery_candles: recovery, index: i,
              strength: exceedance < range * 0.1 ? 'HIGH' : exceedance < range * 0.2 ? 'MEDIUM' : 'LOW',
            });
            break;
          }
        }
      }
      if (sl.type === 'high') {
        for (let i = sl.index + 1; i < len; i++) {
          const exceedance = highs[i] - sl.price;
          const range = highs[i] - lows[i];
          if (exceedance > 0 && exceedance < range * 0.3 && closes[i] < sl.price) {
            const recovery = i + 1 < len && closes[i + 1] < closes[i] ? 1 : 2;
            hunts.push({
              type: 'hunt_above_high', hunt_price: highs[i],
              swing_level: sl.price, recovery_candles: recovery, index: i,
              strength: exceedance < range * 0.1 ? 'HIGH' : exceedance < range * 0.2 ? 'MEDIUM' : 'LOW',
            });
            break;
          }
        }
      }
    }
    return hunts;
  }

  detectLiquidityGrab(highs: number[], lows: number[], opens: number[], closes: number[], volumes: number[]): LiquidityGrab[] {
    const grabs: LiquidityGrab[] = [];
    const len = closes.length;
    if (len < 10) return grabs;
    const avgVol = avg(volumes);
    const avgBody = avg(closes.map((c, i) => Math.abs(c - opens[i])));

    for (let i = 5; i < len; i++) {
      const prevHigh = Math.max(...highs.slice(i - 5, i));
      const prevLow = Math.min(...lows.slice(i - 5, i));
      const body = Math.abs(closes[i] - opens[i]);
      const volSpike = avgVol > 0 ? volumes[i] / avgVol : 1;

      // Grab above
      if (highs[i] > prevHigh && closes[i] < opens[i] && volSpike > 1.5 && body > avgBody) {
        grabs.push({
          type: 'liquidity_grab_high', price: highs[i],
          volume_spike: Math.round(volSpike * 10) / 10, index: i,
          reversal_strength: Math.min(10, Math.round((body / avgBody) * 3 + volSpike)),
        });
      }
      // Grab below
      if (lows[i] < prevLow && closes[i] > opens[i] && volSpike > 1.5 && body > avgBody) {
        grabs.push({
          type: 'liquidity_grab_low', price: lows[i],
          volume_spike: Math.round(volSpike * 10) / 10, index: i,
          reversal_strength: Math.min(10, Math.round((body / avgBody) * 3 + volSpike)),
        });
      }
    }
    return grabs;
  }
}
