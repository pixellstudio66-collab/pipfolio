import type { LiquidityPool, BuySellLiquidity, PriceVoid, CumulativeDelta } from './types';
import { findSwingHighs, findSwingLows, pricesNear, avg } from './helpers';

export class LiquidityAnalyzer {
  detectLiquidityPools(highs: number[], lows: number[], closes: number[], volumes: number[]): LiquidityPool[] {
    const pools: LiquidityPool[] = [];
    const currentPrice = closes[closes.length - 1];
    const swingHighs = findSwingHighs(highs, 3);
    const swingLows = findSwingLows(lows, 3);

    // Find equal highs
    const usedH = new Set<number>();
    for (let i = 0; i < swingHighs.length; i++) {
      if (usedH.has(i)) continue;
      const group = [swingHighs[i]];
      for (let j = i + 1; j < swingHighs.length; j++) {
        if (usedH.has(j)) continue;
        if (pricesNear(swingHighs[i].price, swingHighs[j].price, 0.15)) {
          group.push(swingHighs[j]);
          usedH.add(j);
        }
      }
      if (group.length >= 2) {
        const avgPrice = group.reduce((s, g) => s + g.price, 0) / group.length;
        pools.push({
          type: 'EQH', price: avgPrice, count: group.length,
          size: group.length >= 3 ? 'major' : 'minor',
          distance_from_current_pct: Math.abs((avgPrice - currentPrice) / currentPrice) * 100,
        });
      }
      usedH.add(i);
    }

    // Find equal lows
    const usedL = new Set<number>();
    for (let i = 0; i < swingLows.length; i++) {
      if (usedL.has(i)) continue;
      const group = [swingLows[i]];
      for (let j = i + 1; j < swingLows.length; j++) {
        if (usedL.has(j)) continue;
        if (pricesNear(swingLows[i].price, swingLows[j].price, 0.15)) {
          group.push(swingLows[j]);
          usedL.add(j);
        }
      }
      if (group.length >= 2) {
        const avgPrice = group.reduce((s, g) => s + g.price, 0) / group.length;
        pools.push({
          type: 'EQL', price: avgPrice, count: group.length,
          size: group.length >= 3 ? 'major' : 'minor',
          distance_from_current_pct: Math.abs((avgPrice - currentPrice) / currentPrice) * 100,
        });
      }
      usedL.add(i);
    }

    return pools.sort((a, b) => a.distance_from_current_pct - b.distance_from_current_pct);
  }

  detectBuySellSideLiquidity(highs: number[], lows: number[], closes: number[]): BuySellLiquidity {
    const currentPrice = closes[closes.length - 1];
    const swingHighs = findSwingHighs(highs, 3);
    const swingLows = findSwingLows(lows, 3);

    const buySide = swingHighs
      .filter(s => s.price > currentPrice)
      .map(s => ({ price: s.price, strength: 5 }))
      .sort((a, b) => a.price - b.price);

    const sellSide = swingLows
      .filter(s => s.price < currentPrice)
      .map(s => ({ price: s.price, strength: 5 }))
      .sort((a, b) => b.price - a.price);

    // Nearest target is the one closest to current price
    const nearestBuy = buySide[0];
    const nearestSell = sellSide[0];

    let target: { price: number; type: string } | null = null;
    let direction: 'up' | 'down' = 'up';
    let confidence = 5;

    if (nearestBuy && nearestSell) {
      const distUp = nearestBuy.price - currentPrice;
      const distDown = currentPrice - nearestSell.price;
      if (distDown < distUp) {
        target = { price: nearestSell.price, type: 'sell_side' };
        direction = 'down';
      } else {
        target = { price: nearestBuy.price, type: 'buy_side' };
        direction = 'up';
      }
    } else if (nearestBuy) {
      target = { price: nearestBuy.price, type: 'buy_side' };
      direction = 'up';
    } else if (nearestSell) {
      target = { price: nearestSell.price, type: 'sell_side' };
      direction = 'down';
    }

    return { buy_side: buySide, sell_side: sellSide, next_likely_target: target, direction_of_sweep: direction, confidence };
  }

  detectVoidsAndVacuums(highs: number[], lows: number[], opens: number[], closes: number[], volumes: number[]): PriceVoid[] {
    const voids: PriceVoid[] = [];
    const len = closes.length;
    if (len < 5) return voids;

    const avgBody = avg(closes.map((c, i) => Math.abs(c - opens[i])));
    const avgVol = avg(volumes);

    for (let i = 1; i < len; i++) {
      const body = Math.abs(closes[i] - opens[i]);
      if (body > avgBody * 2 && volumes[i] < avgVol * 0.8) {
        const top = Math.max(opens[i], closes[i]);
        const bottom = Math.min(opens[i], closes[i]);
        // Check if already filled
        let filled = false;
        for (let k = i + 1; k < len; k++) {
          if (closes[i] > opens[i] && lows[k] <= bottom) { filled = true; break; }
          if (closes[i] < opens[i] && highs[k] >= top) { filled = true; break; }
        }
        if (!filled) {
          voids.push({ top, bottom, fill_probability: body > avgBody * 3 ? 'high' : 'medium', index: i });
        }
      }
    }
    return voids;
  }

  detectCumulativeDeltaImbalance(closes: number[], volumes: number[], opens: number[], highs: number[], lows: number[]): CumulativeDelta {
    const len = closes.length;
    const lookback = Math.min(20, len);
    const deltas: number[] = [];
    let cumDelta = 0;

    for (let i = len - lookback; i < len; i++) {
      const range = highs[i] - lows[i];
      if (range === 0) { deltas.push(cumDelta); continue; }
      if (closes[i] > opens[i]) {
        cumDelta += volumes[i] * ((closes[i] - opens[i]) / range);
      } else {
        cumDelta -= volumes[i] * ((opens[i] - closes[i]) / range);
      }
      deltas.push(cumDelta);
    }

    // Check divergence
    const priceDirection = closes[len - 1] > closes[len - lookback] ? 'up' : 'down';
    const deltaDirection = deltas[deltas.length - 1] > deltas[0] ? 'up' : 'down';
    let divergence = false;
    let divergenceType: 'bearish_divergence' | 'bullish_divergence' | 'none' = 'none';

    if (priceDirection === 'up' && deltaDirection === 'down') {
      divergence = true;
      divergenceType = 'bearish_divergence';
    } else if (priceDirection === 'down' && deltaDirection === 'up') {
      divergence = true;
      divergenceType = 'bullish_divergence';
    }

    const lastDelta = deltas[deltas.length - 1];
    const netBias = lastDelta > 0 ? 'buying' : lastDelta < 0 ? 'selling' : 'neutral';

    return { cumulative_delta: deltas, divergence, divergence_type: divergenceType, net_bias: netBias };
  }
}
