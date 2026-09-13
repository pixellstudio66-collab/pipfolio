// Deterministic mock trading data for the Pipfolio dashboard suite.

const rand = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
};

const r = rand(42);

export const SYMBOLS = ["XAUUSD", "EURUSD", "BTCUSD", "WTIUSD", "GBPJPY"] as const;

export const account = {
  balance: 99949.7,
  equity: 4880.58,
  todayPnl: 842.1,
  todayPct: 0.84,
  balanceDelta: 0.2,
  drawdownUsedPct: 38,
  drawdownUsed: 1907,
  drawdownLimit: 5000,
  drawdownDelta: -2.1,
  profitTargetPct: 62,
  profitCurrent: 6200,
  profitTarget: 10000,
  profitDelta: 12,
  avgWin: 32.16,
  avgLoss: 38.44,
  winRatio: 31.58,
  profitFactor: 1.72,
  id: "MT5 1014539",
  plan: "STUDENT",
  status: "DISABLED" as "DISABLED" | "ACTIVE",
  trades: 19,
  daysTraded: 5,
  createdAt: "Aug 15, 2026",
};

export const balanceSeries = Array.from({ length: 90 }).map((_, i) => {
  const drift = Math.sin(i / 9) * 40 + i * 1.6;
  const noise = (r() - 0.45) * 60;
  return {
    day: `D${i + 1}`,
    balance: Math.round((98800 + drift * 12 + noise * 4) * 100) / 100,
    volume: Math.round(r() * 180 + 20),
  };
});

export const currencyVolume = [
  { symbol: "EURUSD", value: 21400 },
  { symbol: "GBPJPY", value: 28900 },
  { symbol: "BTCUSD", value: 16200 },
  { symbol: "XAUUSD", value: 38154, highlight: true },
  { symbol: "WTIUSD", value: 12600 },
  { symbol: "USDJPY", value: 24100 },
  { symbol: "AUDUSD", value: 9800 },
];

export const openPositions = [
  { pair: "EUR/USD", side: "Buy", lots: 0.5, pnl: 142.3, tint: "#3B82F6" },
  { pair: "GBP/JPY", side: "Sell", lots: 0.25, pnl: -38.1, tint: "#F97316" },
  { pair: "XAU/USD", side: "Buy", lots: 0.1, pnl: 312.4, tint: "#00D964" },
  { pair: "BTC/ETH", side: "Buy", lots: 1, pnl: 69.55, tint: "#8B5CF6" },
];

// ---- Calendar -------------------------------------------------------------
export type CalDay = { date: Date; pnl: number; trades: number; winPct: number };

export function buildCalendar(year: number, month: number): CalDay[] {
  const days = new Date(year, month + 1, 0).getDate();
  const gen = rand(year * 100 + month);
  const out: CalDay[] = [];
  for (let d = 1; d <= days; d++) {
    const v = gen();
    if (v < 0.62) continue;
    const win = gen();
    out.push({
      date: new Date(year, month, d),
      pnl: Math.round((win > 0.42 ? gen() * 14000 + 200 : -(gen() * 9000 + 200)) * 100) / 100,
      trades: Math.max(1, Math.round(gen() * 18)),
      winPct: Math.round(gen() * 100),
    });
  }
  return out;
}

// ---- Analytics ------------------------------------------------------------
export const dailyPnl = Array.from({ length: 30 }).map((_, i) => ({
  day: i + 1,
  pnl: Math.round(((r() - 0.42) * 12000) * 100) / 100,
}));

export const winLoss = [
  { name: "Wins", value: 47, color: "#00D964" },
  { name: "Losses", value: 75, color: "#F0424D" },
];

export const equityCurve = Array.from({ length: 60 }).map((_, i) => {
  const base = Math.sin(i / 7) * 9000 + i * 620;
  return { t: i + 1, equity: Math.round(base + r() * 3000) };
});

export const holdTime = { winners: 41, losers: 509 };

export const pnlDistribution = [
  { bucket: "-$3.4k", count: 2 },
  { bucket: "-$2.4k", count: 5 },
  { bucket: "-$1.4k", count: 19 },
  { bucket: "-$392", count: 62 },
  { bucket: "$617", count: 11 },
  { bucket: "$1.6k", count: 4 },
  { bucket: "$2.6k", count: 3 },
  { bucket: "$3.6k", count: 6 },
  { bucket: "$4.7k", count: 12 },
  { bucket: "$5.7k", count: 2 },
  { bucket: "$6.7k", count: 1 },
  { bucket: "$7.7k", count: 2 },
];

export const rolling = Array.from({ length: 60 }).map((_, i) => ({
  trade: i + 1,
  winRate: Math.round(28 + Math.sin(i / 6) * 22 + r() * 8),
  profitFactor: Math.round((1.1 + Math.sin(i / 5 + 1) * 0.8 + r() * 0.6) * 100) / 100,
}));

export const assetClasses = [
  { name: "Commodities", pnl: 58200, trades: 84, win: 38 },
  { name: "Crypto", pnl: -13800, trades: 38, win: 29 },
  { name: "Forex", pnl: 22400, trades: 61, win: 44 },
];

export const timeOfDay = Array.from({ length: 12 }).map((_, i) => ({
  hour: `${String(i * 2).padStart(2, "0")}:00`,
  pnl: Math.round((Math.cos(i / 2.4) * 32000 + (r() - 0.5) * 9000)),
}));

export const drawdown = Array.from({ length: 40 }).map((_, i) => ({
  t: i + 1,
  dd: -Math.round(Math.abs(Math.sin(i / 11)) * 41600 + r() * 4000),
}));

export const streak = {
  current: -3,
  longestWin: 11,
  longestLoss: 18,
  history: ["W5", "L4", "W10", "L16", "W3", "L14", "W1", "L18", "W11", "L3"],
};

export const profitDistribution = [
  { name: "Wins", value: 47, color: "#00D964" },
  { name: "Losses", value: 38, color: "#F0424D" },
  { name: "Breakeven", value: 15, color: "#F97316" },
];

export const symbolPnl = [
  { symbol: "WTIUSD", pnl: 23773, trades: 7, win: 86 },
  { symbol: "XAUUSD", pnl: 23277.9, trades: 63, win: 40 },
  { symbol: "XAUAUD", pnl: 7019.14, trades: 14, win: 7 },
  { symbol: "BTCUSD", pnl: -10959.76, trades: 38, win: 29 },
];

export const pnlByDay = [
  { day: "Mon", pnl: -8200 },
  { day: "Tue", pnl: -6400 },
  { day: "Wed", pnl: -11200 },
  { day: "Thu", pnl: 61400 },
  { day: "Fri", pnl: 12800 },
];

export const aiScore = {
  total: 65,
  level: "Intermediate",
  breakdown: [
    { label: "Win Rate", value: 42 },
    { label: "Risk/Reward", value: 95 },
    { label: "Consistency", value: 66 },
    { label: "Max Drawdown", value: 26 },
    { label: "Profitability", value: 72 },
    { label: "Recovery", value: 90 },
  ],
  tips: [
    "Reduce risk per trade to limit your peak-to-trough drawdown",
    "Work on your entry timing and setup selection",
    "Solid trading! Focus on your weakest dimension to reach elite status",
  ],
};

export const recentTrades = [
  { symbol: "XAUUSD", dir: "Buy", pnl: -1056 },
  { symbol: "WTIUSD", dir: "Sell", pnl: 8189.91 },
  { symbol: "BTCUSD", dir: "Buy", pnl: -3926 },
  { symbol: "EURUSD", dir: "Buy", pnl: 2393.41 },
  { symbol: "GBPJPY", dir: "Sell", pnl: 617.2 },
];

export const money = (n: number, digits = 2) =>
  `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

export const compact = (n: number) =>
  `${n < 0 ? "-" : "+"}$${Math.abs(n) >= 1000 ? (Math.abs(n) / 1000).toFixed(1) + "K" : Math.abs(n).toFixed(0)}`;
