// Timeframe definitions for the Replay Engine.
// Only timeframes with an available data provider are wired for now.
// Extending this list is a matter of adding an entry + a provider mapping.

export type TimeframeId =
  | "1m" | "3m" | "5m" | "15m" | "30m"
  | "1h" | "2h" | "4h" | "6h" | "8h" | "12h"
  | "1d" | "1w";

export interface TimeframeDef {
  id: TimeframeId;
  label: string;
  seconds: number;
  binanceInterval: string; // maps to Binance klines `interval`
}

export const TIMEFRAMES: TimeframeDef[] = [
  { id: "1m",  label: "1m",  seconds: 60,       binanceInterval: "1m"  },
  { id: "3m",  label: "3m",  seconds: 180,      binanceInterval: "3m"  },
  { id: "5m",  label: "5m",  seconds: 300,      binanceInterval: "5m"  },
  { id: "15m", label: "15m", seconds: 900,      binanceInterval: "15m" },
  { id: "30m", label: "30m", seconds: 1800,     binanceInterval: "30m" },
  { id: "1h",  label: "1H",  seconds: 3600,     binanceInterval: "1h"  },
  { id: "2h",  label: "2H",  seconds: 7200,     binanceInterval: "2h"  },
  { id: "4h",  label: "4H",  seconds: 14400,    binanceInterval: "4h"  },
  { id: "6h",  label: "6H",  seconds: 21600,    binanceInterval: "6h"  },
  { id: "8h",  label: "8H",  seconds: 28800,    binanceInterval: "8h"  },
  { id: "12h", label: "12H", seconds: 43200,    binanceInterval: "12h" },
  { id: "1d",  label: "1D",  seconds: 86400,    binanceInterval: "1d"  },
  { id: "1w",  label: "1W",  seconds: 604800,   binanceInterval: "1w"  },
];

export const getTimeframe = (id: TimeframeId): TimeframeDef =>
  TIMEFRAMES.find((t) => t.id === id) || TIMEFRAMES[0];

export const REPLAY_SPEEDS = [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100] as const;
export type ReplaySpeed = typeof REPLAY_SPEEDS[number];
