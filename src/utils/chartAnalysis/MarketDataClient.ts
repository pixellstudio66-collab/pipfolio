import { supabase } from "@/integrations/supabase/client";
import type { OHLCVData } from "./types";
import { ChartDataExtractor } from "./ChartDataExtractor";

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/market-data`;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function inferTimeframe(interval: string): string {
  const m: Record<string, string> = {
    "1": "1m", "5": "5m", "15": "15m", "30": "30m",
    "60": "1H", "240": "4H", "D": "1D", "W": "1W",
  };
  return m[interval] || interval;
}

/**
 * Fetches REAL OHLCV from the market-data edge function.
 * Falls back to deterministic generated data if the network call fails,
 * so analysis is never empty.
 */
export async function fetchRealOHLCV(
  symbol: string,
  interval: string,
  outputsize = 200
): Promise<OHLCVData & { source: "live" | "fallback" }> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token ?? ANON;
    const url = `${FN_URL}?type=ohlcv&symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(interval)}&outputsize=${outputsize}`;
    const r = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, apikey: ANON },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    if (d.error || !d.closes?.length) throw new Error(d.error || "no data");
    return {
      symbol, timeframe: inferTimeframe(interval),
      opens: d.opens, highs: d.highs, lows: d.lows, closes: d.closes,
      volumes: d.volumes, timestamps: d.timestamps,
      source: "live",
    };
  } catch (e) {
    console.warn("[fetchRealOHLCV] live fetch failed, using fallback:", e);
    const fb = ChartDataExtractor.generateData(symbol, interval, outputsize);
    return { ...fb, source: "fallback" };
  }
}

export interface RealQuote { price: number; changePercent: number }

export async function fetchRealQuotes(symbols: string[]): Promise<Record<string, RealQuote>> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token ?? ANON;
  const url = `${FN_URL}?type=quotes&symbols=${encodeURIComponent(symbols.join(","))}`;
  const r = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, apikey: ANON },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  return d.quotes ?? {};
}
