/** Round to precision appropriate for the instrument */
export function roundPrice(price: number, decimals = 5): number {
  const f = Math.pow(10, decimals);
  return Math.round(price * f) / f;
}

/** Check if two prices are within a percentage tolerance */
export function pricesNear(a: number, b: number, tolerancePct = 0.3): boolean {
  if (a === 0 && b === 0) return true;
  const avg = (Math.abs(a) + Math.abs(b)) / 2;
  if (avg === 0) return true;
  return (Math.abs(a - b) / avg) * 100 <= tolerancePct;
}

/** Get average of an array */
export function avg(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

/** Calculate percentage change */
export function pctChange(from: number, to: number): number {
  if (from === 0) return 0;
  return ((to - from) / Math.abs(from)) * 100;
}

/** Detect swing highs (local maxima) */
export function findSwingHighs(highs: number[], lookback = 5): { index: number; price: number }[] {
  const results: { index: number; price: number }[] = [];
  for (let i = lookback; i < highs.length - lookback; i++) {
    let isSwing = true;
    for (let j = 1; j <= lookback; j++) {
      if (highs[i] <= highs[i - j] || highs[i] <= highs[i + j]) {
        isSwing = false;
        break;
      }
    }
    if (isSwing) results.push({ index: i, price: highs[i] });
  }
  return results;
}

/** Detect swing lows (local minima) */
export function findSwingLows(lows: number[], lookback = 5): { index: number; price: number }[] {
  const results: { index: number; price: number }[] = [];
  for (let i = lookback; i < lows.length - lookback; i++) {
    let isSwing = true;
    for (let j = 1; j <= lookback; j++) {
      if (lows[i] >= lows[i - j] || lows[i] >= lows[i + j]) {
        isSwing = false;
        break;
      }
    }
    if (isSwing) results.push({ index: i, price: lows[i] });
  }
  return results;
}

/** Infer the instrument type from the symbol name */
export function inferInstrumentType(symbol: string): 'forex' | 'crypto' | 'index' | 'commodity' | 'stock' {
  const s = symbol.toUpperCase();
  if (s.includes('BTC') || s.includes('ETH') || s.includes('XRP') || s.includes('SOL') || s.includes('DOGE'))
    return 'crypto';
  if (s.includes('SPX') || s.includes('NAS') || s.includes('DJI') || s.includes('DAX') || s.includes('FTSE') || s.includes('US30') || s.includes('US500'))
    return 'index';
  if (s.includes('GOLD') || s.includes('XAU') || s.includes('SILVER') || s.includes('XAG') || s.includes('OIL') || s.includes('BRENT'))
    return 'commodity';
  if (s.includes('USD') || s.includes('EUR') || s.includes('GBP') || s.includes('JPY') || s.includes('CHF') || s.includes('AUD') || s.includes('NZD') || s.includes('CAD'))
    return 'forex';
  return 'stock';
}

/** Infer decimal precision from instrument type */
export function inferPrecision(instrumentType: string): number {
  switch (instrumentType) {
    case 'forex': return 5;
    case 'crypto': return 2;
    case 'index': return 1;
    case 'commodity': return 2;
    default: return 2;
  }
}
