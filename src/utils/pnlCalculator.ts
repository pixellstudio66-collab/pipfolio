/**
 * Instrument-aware P&L + position-size calculator.
 *
 * Handles the three quoting conventions correctly:
 *  - Forex pairs (1 standard lot = 100,000 units of base currency)
 *  - Metals (XAUUSD = 100 oz/lot, XAGUSD = 5,000 oz/lot)
 *  - Indices / Crypto / Stocks (1 unit = 1 contract; size is in units)
 *
 * Also exposes a position-sizing helper that returns the lot size for a
 * given account balance, risk % and stop-loss distance.
 */

export type InstrumentClass = "forex" | "forex_jpy" | "metal_gold" | "metal_silver" | "index" | "crypto" | "stock" | "generic";

const norm = (s: string) => s.toUpperCase().replace(/[\/\s\-_]/g, "");

const FOREX_MAJORS = ["EURUSD", "GBPUSD", "AUDUSD", "NZDUSD", "USDCHF", "USDCAD", "EURGBP", "EURCHF", "GBPCHF", "GBPAUD", "EURAUD", "GBPCAD", "GBPNZD"];
const FOREX_JPY = ["USDJPY", "EURJPY", "GBPJPY", "AUDJPY", "CHFJPY", "CADJPY", "NZDJPY"];
const INDICES = ["SP500", "S&P500", "NASDAQ100", "DOWJONES", "DAX40", "FTSE100", "CAC40", "NIKKEI225", "HANGSENG", "ASX200", "IBEX35", "KOSPI", "NIFTY50", "RUSSELL2000", "EUROSTOXX50", "SMI", "TSX", "MIB", "SHANGHAICOMPOSITE"];

export const classifyInstrument = (instrument: string): InstrumentClass => {
  const i = norm(instrument);
  if (i.includes("XAU") || i === "GOLD") return "metal_gold";
  if (i.includes("XAG") || i === "SILVER") return "metal_silver";
  if (FOREX_JPY.includes(i)) return "forex_jpy";
  if (FOREX_MAJORS.includes(i)) return "forex";
  if (INDICES.includes(i)) return "index";
  if (i.endsWith("USD") && (i.startsWith("BTC") || i.startsWith("ETH") || i.startsWith("XRP") || i.startsWith("SOL") || i.startsWith("ADA") || i.startsWith("DOGE") || i.startsWith("DOT") || i.startsWith("MATIC") || i.startsWith("LTC") || i.startsWith("AVAX") || i.startsWith("LINK") || i.startsWith("UNI") || i.startsWith("ATOM") || i.startsWith("BNB") || i.startsWith("XLM") || i.startsWith("ALGO") || i.startsWith("VET") || i.startsWith("FIL") || i.startsWith("TRX") || i.startsWith("ETC"))) return "crypto";
  return "generic";
};

/** Contract size = how many quote-currency units one "lot" represents. */
export const getContractSize = (cls: InstrumentClass): number => {
  switch (cls) {
    case "forex":
    case "forex_jpy": return 100_000;
    case "metal_gold": return 100;
    case "metal_silver": return 5_000;
    case "crypto":
    case "index":
    case "stock":
    case "generic":
    default: return 1;
  }
};

/** Pip size in price terms (e.g. 0.0001 for EURUSD, 0.01 for USDJPY, 0.1 for XAUUSD). */
export const getPipSize = (cls: InstrumentClass): number => {
  switch (cls) {
    case "forex_jpy": return 0.01;
    case "forex": return 0.0001;
    case "metal_gold": return 0.1;
    case "metal_silver": return 0.01;
    default: return 1; // for indices/crypto we treat 1 price unit = 1 "pip"
  }
};

export interface PnLInput {
  instrument: string;
  direction: "long" | "short" | null | "" | "buy" | "sell";
  entryPrice: number;
  exitPrice?: number | null;
  stopLoss?: number | null;
  target?: number | null;
  /** Position size in LOTS (forex/metals) or units/contracts (others). */
  lots: number;
  fees?: number;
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
}

export const calculatePnL = (i: PnLInput): PnLResult => {
  const cls = classifyInstrument(i.instrument);
  const contractSize = getContractSize(cls);
  const pipSize = getPipSize(cls);
  const dir = i.direction === "short" || i.direction === "sell" ? -1 : 1;
  const lots = Number(i.lots) || 0;
  const entry = Number(i.entryPrice) || 0;
  const exit = i.exitPrice != null ? Number(i.exitPrice) : null;
  const fees = Number(i.fees) || 0;

  const pipValuePerLot = pipSize * contractSize; // value of 1 pip move per 1 lot, in quote currency

  let grossPnL = 0;
  let pips: number | null = null;
  if (exit != null && !isNaN(exit)) {
    const move = (exit - entry) * dir;
    grossPnL = move * contractSize * lots;
    pips = pipSize > 0 ? move / pipSize : null;
  }
  const netPnL = grossPnL - fees;

  const notional = entry * contractSize * lots;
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

  return {
    grossPnL,
    netPnL,
    pips,
    pipValuePerLot,
    rrPlanned,
    rrRealized,
    percentGain,
    isWin: netPnL > 0,
    contractSize,
    pipSize,
  };
};

/** Returns the lot size that risks `riskPercent`% of `balance` over `slDistancePrice`. */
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
