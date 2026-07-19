import { TimeframeDef } from "./timeframes";

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

const BINANCE_HINTS = ["BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "DOGE", "LINK", "AVAX", "MATIC", "DOT", "TON", "TRX", "USDT", "USDC"];

const symbolToBinance = (raw: string): string | null => {
  const s = raw.replace(/[/\-\s]/g, "").toUpperCase();
  if (!BINANCE_HINTS.some((h) => s.includes(h))) return null;
  if (/USDT$/.test(s)) return s;
  if (/USD$/.test(s)) return s.replace(/USD$/, "USDT");
  return s + "USDT";
};

const BINANCE = "https://api.binance.com/api/v3/klines";

async function fetchBinance(symbol: string, tf: TimeframeDef, entryMs: number, windowBars: number): Promise<Candle[] | null> {
  const half = Math.floor(windowBars / 2);
  const startTime = entryMs - half * tf.seconds * 1000;
  const endTime = entryMs + half * tf.seconds * 1000;
  const url = `${BINANCE}?symbol=${symbol}&interval=${tf.binanceInterval}&startTime=${startTime}&endTime=${endTime}&limit=${Math.min(windowBars, 1000)}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const rows = (await res.json()) as any[];
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows.map((r) => ({
      time: Math.floor(r[0] / 1000),
      open: Number(r[1]),
      high: Number(r[2]),
      low: Number(r[3]),
      close: Number(r[4]),
      volume: Number(r[5]),
    }));
  } catch {
    return null;
  }
}

// Twelve Data via our market-data edge function for forex/metals/indices/stocks
async function fetchViaTwelveData(symbol: string, tf: TimeframeDef, bars: number): Promise<Candle[] | null> {
  try {
    const base = (import.meta as any).env.VITE_SUPABASE_URL;
    const key = (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!base) return null;
    const url = `${base}/functions/v1/market-data?type=ohlcv&symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(tf.id)}&outputsize=${bars}`;
    const res = await fetch(url, {
      headers: key ? { Authorization: `Bearer ${key}` } : {},
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.closes || json.closes.length < 5) return null;
    return json.closes.map((_c: number, i: number) => ({
      time: Math.floor(json.timestamps[i] / 1000),
      open: json.opens[i],
      high: json.highs[i],
      low: json.lows[i],
      close: json.closes[i],
      volume: json.volumes?.[i] ?? 0,
    }));
  } catch {
    return null;
  }
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function syntheticCandles(seed: number, entryPrice: number, tf: TimeframeDef, entryMs: number, bars: number): Candle[] {
  const rand = mulberry32(seed);
  const vol = Math.max(entryPrice * 0.0015, 0.0001);
  const half = Math.floor(bars / 2);
  const out: Candle[] = [];
  let close = entryPrice * (1 - (rand() - 0.5) * 0.02);
  for (let i = 0; i < bars; i++) {
    const t = Math.floor((entryMs + (i - half) * tf.seconds * 1000) / 1000);
    const drift = (rand() - 0.5) * vol * 2;
    const wick = Math.abs(rand()) * vol * 1.4;
    const open = close;
    close = Math.max(0.00001, open + drift);
    const high = Math.max(open, close) + wick;
    const low = Math.min(open, close) - wick;
    out.push({ time: t, open, high, low, close, volume: Math.floor(rand() * 1000) });
  }
  const mid = out[half];
  if (mid) {
    const shift = entryPrice - mid.close;
    for (const c of out) {
      c.open += shift * 0.5;
      c.close += shift * 0.5;
      c.high += shift * 0.5;
      c.low += shift * 0.5;
    }
  }
  return out;
}

export interface FetchArgs {
  instrument: string;
  entryPrice: number;
  entryMs: number;
  tf: TimeframeDef;
  bars?: number;
}

export interface FetchResult {
  candles: Candle[];
  source: "binance" | "twelvedata" | "synthetic";
}

/**
 * Best-effort historical fetch:
 * - Crypto → Binance (public REST, no key)
 * - Forex / metals / indices / stocks → Twelve Data via market-data edge function
 * - Fallback → deterministic synthetic (only if both real sources fail)
 */
export async function fetchHistorical({ instrument, entryPrice, entryMs, tf, bars = 300 }: FetchArgs): Promise<FetchResult> {
  const bin = symbolToBinance(instrument);
  if (bin) {
    const data = await fetchBinance(bin, tf, entryMs, bars);
    if (data && data.length >= 20) return { candles: data, source: "binance" };
  }
  const td = await fetchViaTwelveData(instrument, tf, bars);
  if (td && td.length >= 20) return { candles: td, source: "twelvedata" };

  const seed = Array.from(instrument).reduce((s, c) => s + c.charCodeAt(0), 0) + Math.floor(entryMs / 1000);
  return { candles: syntheticCandles(seed, entryPrice, tf, entryMs, bars), source: "synthetic" };
}
