/**
 * Authoritative instrument-aware P&L + position-size calculator.
 * Used by Quick Entry, Pro Entry, Risk Calculator, analytics, and the certificate.
 *
 * Rules:
 *  - Forex non-JPY: contract 100,000; pip = 0.0001; pip value (USD-quoted) = 10 USD per 1 lot
 *  - Forex JPY:     contract 100,000; pip = 0.01;  pip value (USD-quoted) ≈ 1000/price per lot
 *  - XAUUSD:        contract 100 oz;   pip = 0.1;   pip value = $10 per 1 lot (0.1 move × 100)
 *  - XAGUSD:        contract 5,000 oz; pip = 0.01;  pip value = $50 per 1 lot
 *  - Indices/Crypto/Stocks: contract 1; pip = 1 price unit; pnl = (move) × size
 *  - Oil/Gas:       contract 1,000; pip = 0.01
 */

export type InstrumentClass =
  | "forex" | "forex_jpy"
  | "metal_gold" | "metal_silver" | "metal_platinum" | "metal_palladium" | "metal_copper"
  | "oil" | "gas" | "ag"
  | "index" | "crypto" | "stock" | "generic";

const norm = (s: string) => (s || "").toUpperCase().replace(/[\/\s\-_&]/g, "");

const FOREX_NON_JPY = new Set([
  "EURUSD","GBPUSD","AUDUSD","NZDUSD","USDCHF","USDCAD",
  "EURGBP","EURCHF","EURAUD","EURCAD","EURNZD",
  "GBPCHF","GBPAUD","GBPCAD","GBPNZD",
  "AUDCAD","AUDCHF","AUDNZD","NZDCAD","NZDCHF","CADCHF",
]);
const FOREX_JPY = new Set([
  "USDJPY","EURJPY","GBPJPY","AUDJPY","CHFJPY","CADJPY","NZDJPY",
]);
const INDICES = new Set([
  "SP500","SPX500","US500","NAS100","NASDAQ100","NASDAQ","NDX","USTEC",
  "DOWJONES","DJ30","US30","DAX40","DAX30","GER40","GER30",
  "FTSE100","UK100","CAC40","FRA40","NIKKEI225","JPN225","NI225",
  "HANGSENG","HK50","ASX200","AUS200","IBEX35","SPA35",
  "KOSPI","NIFTY50","SHANGHAICOMPOSITE","SHA50","RUSSELL2000","US2000",
  "EUROSTOXX50","STOXX50","SMI","SUI20","TSX","CA60","MIB","ITA40",
]);
const CRYPTO_PREFIX = ["BTC","ETH","BNB","XRP","ADA","SOL","DOGE","DOT","MATIC","LTC","AVAX","LINK","UNI","ATOM","XLM","ALGO","VET","FIL","TRX","ETC","SHIB","NEAR","ARB","OP","SUI","APT"];

export const classifyInstrument = (instrument: string): InstrumentClass => {
  const i = norm(instrument);
  if (!i) return "generic";
  if (i.includes("XAU") || i === "GOLD") return "metal_gold";
  if (i.includes("XAG") || i === "SILVER") return "metal_silver";
  if (i.includes("XPT") || i === "PLATINUM") return "metal_platinum";
  if (i.includes("XPD") || i === "PALLADIUM") return "metal_palladium";
  if (i === "COPPER" || i.includes("XCU")) return "metal_copper";
  if (i.includes("WTI") || i === "CRUDEOIL" || i === "OIL" || i === "USOIL" || i === "UKOIL" || i === "BRENT") return "oil";
  if (i === "NATURALGAS" || i === "NGAS" || i === "NG") return "gas";
  if (["WHEAT","CORN","SOYBEANS","COFFEE","SUGAR","COTTON","COCOA"].includes(i)) return "ag";
  if (FOREX_JPY.has(i)) return "forex_jpy";
  if (FOREX_NON_JPY.has(i)) return "forex";
  if (INDICES.has(i)) return "index";
  if (CRYPTO_PREFIX.some((p) => i.startsWith(p)) && (i.endsWith("USD") || i.endsWith("USDT"))) return "crypto";
  // Heuristic: 6-letter ABC/XYZ with known currency codes
  if (/^[A-Z]{6}$/.test(i)) {
    if (i.endsWith("JPY")) return "forex_jpy";
    return "forex";
  }
  return "generic";
};

/** Contract size: quote-currency units per 1 lot. */
export const getContractSize = (cls: InstrumentClass): number => {
  switch (cls) {
    case "forex": case "forex_jpy": return 100_000;
    case "metal_gold": return 100;
    case "metal_silver": return 5_000;
    case "metal_platinum": case "metal_palladium": return 50;
    case "metal_copper": return 25_000;
    case "oil": return 1_000;
    case "gas": return 10_000;
    case "ag": return 5_000;
    default: return 1; // indices, crypto, stocks treated as 1 unit per "lot"
  }
};

/** Pip size in price terms. */
export const getPipSize = (cls: InstrumentClass): number => {
  switch (cls) {
    case "forex_jpy": return 0.01;
    case "forex": return 0.0001;
    case "metal_gold": return 0.1;
    case "metal_silver": return 0.01;
    case "metal_platinum": case "metal_palladium": case "metal_copper": return 0.01;
    case "oil": case "gas": case "ag": return 0.01;
    default: return 1;
  }
};

export interface PnLInput {
  instrument: string;
  direction: "long" | "short" | null | "" | "buy" | "sell";
  entryPrice: number;
  exitPrice?: number | null;
  stopLoss?: number | null;
  target?: number | null;
  /** Lots (forex/metals/commodities) or units/contracts (indices/crypto/stocks). */
  lots: number;
  fees?: number;
  /** Optional account leverage for margin calc. e.g. 100 for 1:100. */
  leverage?: number | null;
}

export interface PnLResult {
  grossPnL: number;
  netPnL: number;
  pips: number | null;
  pipValuePerLot: number;
  rrPlanned: number | null;
  rrRealized: number | null;
  percentGain: number;
  isWin: boolean;
  contractSize: number;
  pipSize: number;
  notional: number;
  /** Required margin in quote currency; null when leverage unknown. */
  margin: number | null;
  instrumentClass: InstrumentClass;
}

export const calculatePnL = (i: PnLInput): PnLResult => {
  const cls = classifyInstrument(i.instrument);
  const contractSize = getContractSize(cls);
  const pipSize = getPipSize(cls);
  const dir = i.direction === "short" || i.direction === "sell" ? -1 : 1;
  const lots = Number(i.lots) || 0;
  const entry = Number(i.entryPrice) || 0;
  const exit = i.exitPrice != null && !isNaN(Number(i.exitPrice)) ? Number(i.exitPrice) : null;
  const fees = Number(i.fees) || 0;

  // Account-currency (USD) conversion factor for the quoted P&L.
  // For pairs whose quote currency is USD (EURUSD, XAUUSD, BTCUSD...) → factor 1.
  // For pairs where USD is the BASE (USDJPY, USDCHF, USDCAD) → divide by current price.
  // For pure crosses (EURJPY, GBPJPY, EURGBP) → approximate via exit/entry price.
  const sym = norm(i.instrument);
  let convDivisor = 1;
  if (cls === "forex" || cls === "forex_jpy") {
    const base = sym.slice(0, 3);
    const quote = sym.slice(3, 6);
    const ref = exit ?? entry;
    if (quote === "USD") convDivisor = 1;
    else if (base === "USD" && ref > 0) convDivisor = ref;
    else if (ref > 0) convDivisor = ref; // approximation for crosses
  }

  let grossPnLQuote = 0;
  let pips: number | null = null;
  if (exit != null) {
    const move = (exit - entry) * dir;
    grossPnLQuote = move * contractSize * lots;
    pips = pipSize > 0 ? move / pipSize : null;
  }
  const grossPnL = grossPnLQuote / (convDivisor || 1);
  const netPnL = grossPnL - fees;

  const pipValuePerLot = (pipSize * contractSize) / (convDivisor || 1);

  const notionalQuote = entry * contractSize * lots;
  const notional = notionalQuote / (convDivisor || 1);
  const percentGain = notional > 0 ? (grossPnL / notional) * 100 : 0;

  const rrPlanned = (i.stopLoss != null && i.target != null && entry)
    ? (() => {
        const risk = Math.abs(entry - Number(i.stopLoss));
        const reward = Math.abs(Number(i.target) - entry);
        return risk > 0 ? reward / risk : null;
      })()
    : null;

  const rrRealized = (i.stopLoss != null && exit != null && entry)
    ? (() => {
        const risk = Math.abs(entry - Number(i.stopLoss));
        const reward = (exit - entry) * dir;
        return risk > 0 ? reward / risk : null;
      })()
    : null;

  const leverage = i.leverage && i.leverage > 0 ? i.leverage : null;
  const margin = leverage ? notional / leverage : null;

  return {
    grossPnL, netPnL, pips, pipValuePerLot,
    rrPlanned, rrRealized, percentGain,
    isWin: netPnL > 0,
    contractSize, pipSize, notional, margin,
    instrumentClass: cls,
  };
};

/** Lot size that risks `riskPercent`% of `balance` over the stop-loss distance. */
export const calcLotSize = (
  instrument: string,
  balance: number,
  riskPercent: number,
  entryPrice: number,
  stopLossPrice: number,
): { lots: number; riskAmount: number; pipsAtRisk: number; pipValuePerLot: number } => {
  const cls = classifyInstrument(instrument);
  const contractSize = getContractSize(cls);
  const pipSize = getPipSize(cls);
  const riskAmount = balance * (riskPercent / 100);
  const distance = Math.abs(entryPrice - stopLossPrice);
  const pipsAtRisk = pipSize > 0 ? distance / pipSize : distance;
  const pipValuePerLot = pipSize * contractSize;
  const perLotRisk = distance * contractSize;
  const lots = perLotRisk > 0 ? riskAmount / perLotRisk : 0;
  return { lots, riskAmount, pipsAtRisk, pipValuePerLot };
};
