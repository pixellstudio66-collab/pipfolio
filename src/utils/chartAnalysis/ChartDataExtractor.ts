import type { OHLCVData } from './types';

/**
 * Generates simulated OHLCV data for analysis.
 * Since TradingView widgets run in cross-origin iframes, we cannot extract
 * live data from them. This generator creates realistic price action
 * seeded by the symbol for deterministic results.
 *
 * To use real data, replace generateData() with an API fetch.
 */
export class ChartDataExtractor {
  private static hashSymbol(symbol: string): number {
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) {
      hash = ((hash << 5) - hash + symbol.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  private static seededRandom(seed: number): () => number {
    let s = seed;
    return () => {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  static getBasePrice(symbol: string): number {
    const s = symbol.toUpperCase();
    if (s.includes('EURUSD')) return 1.085;
    if (s.includes('GBPUSD')) return 1.265;
    if (s.includes('USDJPY')) return 154.5;
    if (s.includes('AUDUSD')) return 0.655;
    if (s.includes('USDCAD')) return 1.365;
    if (s.includes('USDCHF')) return 0.885;
    if (s.includes('NZDUSD')) return 0.595;
    if (s.includes('BTCUSD') || s.includes('BTC')) return 84500;
    if (s.includes('ETHUSD') || s.includes('ETH')) return 3250;
    if (s.includes('GOLD') || s.includes('XAU')) return 2650;
    if (s.includes('SILVER') || s.includes('XAG')) return 31.5;
    if (s.includes('SPX') || s.includes('US500')) return 5450;
    if (s.includes('NAS') || s.includes('US100')) return 17800;
    if (s.includes('US30') || s.includes('DJI')) return 39500;
    if (s.includes('OIL') || s.includes('BRENT')) return 78.5;
    if (s.includes('DAX')) return 18200;
    return 100;
  }

  static getVolatility(symbol: string): number {
    const s = symbol.toUpperCase();
    if (s.includes('BTC')) return 0.015;
    if (s.includes('ETH')) return 0.02;
    if (s.includes('GOLD') || s.includes('XAU')) return 0.008;
    if (s.includes('SPX') || s.includes('NAS') || s.includes('US')) return 0.006;
    if (s.includes('USD') || s.includes('EUR') || s.includes('GBP')) return 0.003;
    return 0.01;
  }

  static inferTimeframe(interval: string): string {
    const map: Record<string, string> = {
      '1': '1m', '5': '5m', '15': '15m', '30': '30m',
      '60': '1H', '240': '4H', 'D': '1D', 'W': '1W',
    };
    return map[interval] || '1H';
  }

  static getIntervalMs(interval: string): number {
    const map: Record<string, number> = {
      '1': 60000, '5': 300000, '15': 900000, '30': 1800000,
      '60': 3600000, '240': 14400000, 'D': 86400000, 'W': 604800000,
    };
    return map[interval] || 3600000;
  }

  /**
   * Generate realistic OHLCV data for analysis.
   * Uses a random walk with mean reversion and volatility clustering.
   */
  static generateData(symbol: string, interval: string, candleCount = 200): OHLCVData {
    const base = this.getBasePrice(symbol);
    const vol = this.getVolatility(symbol);
    const seed = this.hashSymbol(symbol) + Math.floor(Date.now() / (this.getIntervalMs(interval) * 10));
    const rand = this.seededRandom(seed);

    const opens: number[] = [];
    const highs: number[] = [];
    const lows: number[] = [];
    const closes: number[] = [];
    const volumes: number[] = [];
    const timestamps: number[] = [];

    let price = base;
    const now = Date.now();
    const intervalMs = this.getIntervalMs(interval);
    let trend = 0; // mean-reverting trend component

    for (let i = 0; i < candleCount; i++) {
      const t = now - (candleCount - i) * intervalMs;
      // Trend with mean reversion
      trend += (rand() - 0.5) * 0.3;
      trend *= 0.95; // decay

      const change = (rand() - 0.48 + trend * 0.05) * vol * price;
      const open = price;
      const close = open + change;
      const wickUp = Math.abs(change) * (0.2 + rand() * 0.8);
      const wickDown = Math.abs(change) * (0.2 + rand() * 0.8);
      const high = Math.max(open, close) + wickUp;
      const low = Math.min(open, close) - wickDown;
      const volume = Math.round(1000 + rand() * 9000 * (1 + Math.abs(trend)));

      opens.push(open);
      highs.push(high);
      lows.push(Math.max(0.001, low));
      closes.push(close);
      volumes.push(volume);
      timestamps.push(t);

      price = close;
    }

    return {
      opens, highs, lows, closes, volumes, timestamps,
      timeframe: this.inferTimeframe(interval),
      symbol,
    };
  }
}
