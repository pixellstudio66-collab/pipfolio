// Real-time market data proxy: CoinGecko (crypto, no key) + Twelve Data (forex/metals/indices/stocks).
// Endpoints:
//   GET ?type=quotes&symbols=BTC/USD,ETH/USD,EUR/USD,XAU/USD
//   GET ?type=ohlcv&symbol=EUR/USD&interval=1h&outputsize=200

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TD_KEY = Deno.env.get("TWELVE_DATA_API_KEY") ?? "";

// Map common symbols to CoinGecko IDs (preferred, no key)
const COINGECKO_IDS: Record<string, string> = {
  "BTC/USD": "bitcoin", "BTCUSD": "bitcoin", "BTCUSDT": "bitcoin",
  "ETH/USD": "ethereum", "ETHUSD": "ethereum", "ETHUSDT": "ethereum",
  "SOL/USD": "solana", "SOLUSD": "solana",
  "BNB/USD": "binancecoin", "XRP/USD": "ripple",
  "ADA/USD": "cardano", "DOGE/USD": "dogecoin",
};

// Binance symbols for OHLCV (free, no key)
const BINANCE_SYMBOLS: Record<string, string> = {
  "BTC/USD": "BTCUSDT", "BTCUSD": "BTCUSDT",
  "ETH/USD": "ETHUSDT", "ETHUSD": "ETHUSDT",
  "SOL/USD": "SOLUSDT", "BNB/USD": "BNBUSDT",
  "XRP/USD": "XRPUSDT", "ADA/USD": "ADAUSDT", "DOGE/USD": "DOGEUSDT",
};

const TD_INTERVAL: Record<string, string> = {
  "1": "1min", "5": "5min", "15": "15min", "30": "30min",
  "60": "1h", "240": "4h", "D": "1day", "W": "1week",
  "1m": "1min", "5m": "5min", "15m": "15min", "30m": "30min",
  "1h": "1h", "4h": "4h", "1d": "1day", "1w": "1week",
};

const BINANCE_INTERVAL: Record<string, string> = {
  "1": "1m", "5": "5m", "15": "15m", "30": "30m",
  "60": "1h", "240": "4h", "D": "1d", "W": "1w",
  "1m": "1m", "5m": "5m", "15m": "15m", "30m": "30m",
  "1h": "1h", "4h": "4h", "1d": "1d", "1w": "1w",
};

function isCrypto(sym: string): boolean {
  return !!COINGECKO_IDS[sym.toUpperCase()] || !!BINANCE_SYMBOLS[sym.toUpperCase()];
}

function normalizeForexSymbol(sym: string): string {
  const s = sym.toUpperCase();
  if (s === "GOLD") return "XAU/USD";
  if (s === "SILVER") return "XAG/USD";
  if (s.includes("/")) return s;
  if (s.length === 6) return `${s.slice(0, 3)}/${s.slice(3)}`;
  return s;
}

async function fetchCoinGeckoQuotes(symbols: string[]) {
  const ids = symbols
    .map((s) => COINGECKO_IDS[s.toUpperCase()])
    .filter(Boolean)
    .join(",");
  if (!ids) return {};
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`CoinGecko ${r.status}`);
  const data = await r.json();
  const out: Record<string, { price: number; changePercent: number }> = {};
  for (const sym of symbols) {
    const id = COINGECKO_IDS[sym.toUpperCase()];
    if (id && data[id]) {
      out[sym] = {
        price: data[id].usd,
        changePercent: data[id].usd_24h_change ?? 0,
      };
    }
  }
  return out;
}

async function fetchTwelveQuotes(symbols: string[]) {
  if (!TD_KEY || symbols.length === 0) return {};
  const normalized = symbols.map(normalizeForexSymbol);
  const url = `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(normalized.join(","))}&apikey=${TD_KEY}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`TwelveData ${r.status}`);
  const data = await r.json();
  const out: Record<string, { price: number; changePercent: number }> = {};
  const entries = symbols.length === 1 ? { [normalized[0]]: data } : data;
  for (let i = 0; i < symbols.length; i++) {
    const orig = symbols[i];
    const norm = normalized[i];
    const q = entries[norm];
    if (q && q.close) {
      out[orig] = {
        price: parseFloat(q.close),
        changePercent: parseFloat(q.percent_change ?? "0"),
      };
    }
  }
  return out;
}

async function getQuotes(symbols: string[]) {
  const crypto = symbols.filter(isCrypto);
  const forex = symbols.filter((s) => !isCrypto(s));
  const [c, f] = await Promise.all([
    crypto.length ? fetchCoinGeckoQuotes(crypto).catch((e) => { console.error("CG err", e); return {}; }) : {},
    forex.length ? fetchTwelveQuotes(forex).catch((e) => { console.error("TD err", e); return {}; }) : {},
  ]);
  return { ...c, ...f };
}

async function getOHLCV(symbol: string, interval: string, outputsize: number) {
  const sym = symbol.toUpperCase();

  // Crypto via Binance (free, no key)
  if (isCrypto(sym)) {
    const bSym = BINANCE_SYMBOLS[sym] ?? sym.replace("/", "").replace("USD", "USDT");
    const bInt = BINANCE_INTERVAL[interval] ?? "1h";
    const url = `https://api.binance.com/api/v3/klines?symbol=${bSym}&interval=${bInt}&limit=${Math.min(outputsize, 1000)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Binance ${r.status}`);
    const rows: any[] = await r.json();
    return {
      symbol, interval,
      opens: rows.map((c) => parseFloat(c[1])),
      highs: rows.map((c) => parseFloat(c[2])),
      lows: rows.map((c) => parseFloat(c[3])),
      closes: rows.map((c) => parseFloat(c[4])),
      volumes: rows.map((c) => parseFloat(c[5])),
      timestamps: rows.map((c) => Number(c[0])),
      source: "binance",
    };
  }

  // Forex/metals/indices/stocks via Twelve Data
  if (!TD_KEY) throw new Error("TWELVE_DATA_API_KEY not set");
  const tdInt = TD_INTERVAL[interval] ?? "1h";
  const tdSym = normalizeForexSymbol(sym);
  const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(tdSym)}&interval=${tdInt}&outputsize=${outputsize}&apikey=${TD_KEY}&format=JSON`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`TwelveData ${r.status}`);
  const data = await r.json();
  if (data.status === "error") throw new Error(data.message || "TwelveData error");
  const values: any[] = (data.values ?? []).slice().reverse(); // oldest -> newest
  return {
    symbol, interval,
    opens: values.map((v) => parseFloat(v.open)),
    highs: values.map((v) => parseFloat(v.high)),
    lows: values.map((v) => parseFloat(v.low)),
    closes: values.map((v) => parseFloat(v.close)),
    volumes: values.map((v) => parseFloat(v.volume ?? "0")),
    timestamps: values.map((v) => new Date(v.datetime).getTime()),
    source: "twelvedata",
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type") ?? "quotes";

    if (type === "quotes") {
      const raw = url.searchParams.get("symbols") ?? "";
      const symbols = raw.split(",").map((s) => s.trim()).filter(Boolean);
      if (!symbols.length) {
        return new Response(JSON.stringify({ error: "symbols required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const quotes = await getQuotes(symbols);
      return new Response(JSON.stringify({ quotes, ts: Date.now() }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (type === "ohlcv") {
      const symbol = url.searchParams.get("symbol") ?? "";
      const interval = url.searchParams.get("interval") ?? "60";
      const outputsize = Math.min(parseInt(url.searchParams.get("outputsize") ?? "200", 10) || 200, 500);
      if (!symbol) {
        return new Response(JSON.stringify({ error: "symbol required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const ohlcv = await getOHLCV(symbol, interval, outputsize);
      return new Response(JSON.stringify(ohlcv), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "unknown type" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("market-data error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
