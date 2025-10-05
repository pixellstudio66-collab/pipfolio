export const INSTRUMENTS = {
  forex: [
    "EUR/USD", "GBP/USD", "USD/JPY", "USD/CHF", "AUD/USD", "USD/CAD", "NZD/USD",
    "EUR/GBP", "EUR/JPY", "GBP/JPY", "EUR/CHF", "AUD/JPY", "GBP/AUD", "EUR/AUD",
    "CHF/JPY", "CAD/JPY", "NZD/JPY", "GBP/CAD", "GBP/CHF", "GBP/NZD"
  ],
  crypto: [
    "BTC/USD", "ETH/USD", "BNB/USD", "XRP/USD", "ADA/USD", "SOL/USD", "DOGE/USD",
    "DOT/USD", "MATIC/USD", "LTC/USD", "AVAX/USD", "LINK/USD", "UNI/USD", "ATOM/USD",
    "XLM/USD", "ALGO/USD", "VET/USD", "FIL/USD", "TRX/USD", "ETC/USD"
  ],
  indices: [
    "S&P 500", "NASDAQ 100", "Dow Jones", "DAX 40", "FTSE 100", "CAC 40", "Nikkei 225",
    "Hang Seng", "ASX 200", "IBEX 35", "KOSPI", "Nifty 50", "Shanghai Composite",
    "Russell 2000", "Euro Stoxx 50", "SMI", "TSX", "MIB"
  ],
  commodities: [
    "Gold", "Silver", "Crude Oil", "Natural Gas", "Copper", "Platinum", "Palladium",
    "Wheat", "Corn", "Soybeans", "Coffee", "Sugar", "Cotton", "Cocoa"
  ]
} as const;

export type InstrumentCategory = keyof typeof INSTRUMENTS;

export const INSTRUMENT_LABELS: Record<InstrumentCategory, string> = {
  forex: "Forex",
  crypto: "Crypto",
  indices: "Indices",
  commodities: "Commodities"
};

export const getAllInstruments = (): readonly string[] => {
  return Object.values(INSTRUMENTS).flat();
};

export const getInstrumentsByCategory = (category: InstrumentCategory): readonly string[] => {
  return INSTRUMENTS[category];
};
