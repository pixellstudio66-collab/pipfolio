// ═══════════════════════════════════════════════════════
// Chart Analysis Types — Complete TypeScript Interfaces
// ═══════════════════════════════════════════════════════

export interface OHLCVData {
  opens: number[];
  highs: number[];
  lows: number[];
  closes: number[];
  volumes: number[];
  timestamps: number[];
  timeframe: string;
  symbol: string;
}

// ICT Types
export interface OrderBlock {
  type: 'bullish' | 'bearish';
  top: number;
  bottom: number;
  index: number;
  strength: number;
  mitigated: boolean;
}

export interface FairValueGap {
  type: 'bullish' | 'bearish';
  top: number;
  bottom: number;
  index: number;
  filled: boolean;
}

export interface BreakerBlock {
  type: 'bullish_breaker' | 'bearish_breaker';
  zone: { top: number; bottom: number };
  index: number;
}

export interface OTEResult {
  ote_low: number;
  ote_mid: number;
  ote_high: number;
  swing_high: number;
  swing_low: number;
}

export interface KillZone {
  name: string;
  start_utc: string;
  end_utc: string;
  isActive: boolean;
  candles_in_zone: number[];
}

export interface InducementSweep {
  type: 'sweep_high' | 'sweep_low';
  price: number;
  index: number;
  reversal_confirmed: boolean;
}

// SMC Types
export interface StructurePoint {
  type: 'HH' | 'HL' | 'LH' | 'LL';
  price: number;
  index: number;
}

export interface BOSEvent {
  type: 'bullish_bos' | 'bearish_bos';
  price: number;
  index: number;
  broken_level: number;
}

export interface CHoCHEvent {
  type: 'bullish_choch' | 'bearish_choch';
  price: number;
  index: number;
  broken_level: number;
}

export interface MarketStructure {
  trend: 'BULLISH' | 'BEARISH' | 'RANGING';
  structure_points: StructurePoint[];
  bos_events: BOSEvent[];
  choch_events: CHoCHEvent[];
  last_bos: BOSEvent | null;
  last_choch: CHoCHEvent | null;
}

export interface PremiumDiscountZone {
  equilibrium: number;
  premium_start: number;
  discount_end: number;
  current_zone: 'premium' | 'discount' | 'equilibrium';
  bias: 'buy' | 'sell';
}

export interface SupplyDemandZone {
  type: 'demand' | 'supply';
  top: number;
  bottom: number;
  strength: 'strong' | 'weak' | 'broken';
  touches: number;
  index: number;
}

export interface Imbalance {
  type: 'bullish_imbalance' | 'bearish_imbalance';
  top: number;
  bottom: number;
  fill_percent: number;
  index: number;
}

export interface InstitutionalPattern {
  pattern: string;
  description: string;
  index: number;
  bias: 'bullish' | 'bearish';
  confidence: number;
}

// S&R Types
export interface SwingLevel {
  type: 'high' | 'low';
  price: number;
  index: number;
  touches: number;
  strength: number;
  flipped: boolean;
}

export interface KeyLevel {
  price: number;
  type: 'major' | 'minor' | 'flipped';
  classification: 'support' | 'resistance';
  touches: number;
  strength: number;
  distance_pct: number;
}

export interface KeyLevelsResult {
  resistances: KeyLevel[];
  supports: KeyLevel[];
  nearest_resistance: KeyLevel | null;
  nearest_support: KeyLevel | null;
  inside_range: boolean;
}

export interface PsychologicalLevel {
  level: number;
  distance_pct: number;
  type: 'round_number';
}

export interface TrendLine {
  type: 'support' | 'resistance';
  points: { index: number; price: number }[];
  slope: number;
  current_value: number;
  broken: boolean;
  touches: number;
}

// Trap Types
export interface TrapSignal {
  type: 'bull_trap' | 'bear_trap';
  breakout_price: number;
  trap_price: number;
  index: number;
  confirmed: boolean;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface FakeoutSignal {
  type: 'fakeout_high' | 'fakeout_low';
  wick_size_pct: number;
  body_size_pct: number;
  level_tested: number;
  index: number;
}

export interface StopHuntSignal {
  type: 'hunt_below_low' | 'hunt_above_high';
  hunt_price: number;
  swing_level: number;
  recovery_candles: number;
  index: number;
  strength: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface LiquidityGrab {
  type: 'liquidity_grab_high' | 'liquidity_grab_low';
  price: number;
  volume_spike: number;
  index: number;
  reversal_strength: number;
}

// Liquidity Types
export interface LiquidityPool {
  type: 'EQH' | 'EQL';
  price: number;
  count: number;
  size: 'major' | 'minor';
  distance_from_current_pct: number;
}

export interface BuySellLiquidity {
  buy_side: { price: number; strength: number }[];
  sell_side: { price: number; strength: number }[];
  next_likely_target: { price: number; type: string } | null;
  direction_of_sweep: 'up' | 'down';
  confidence: number;
}

export interface PriceVoid {
  top: number;
  bottom: number;
  fill_probability: 'high' | 'medium';
  index: number;
}

export interface CumulativeDelta {
  cumulative_delta: number[];
  divergence: boolean;
  divergence_type: 'bearish_divergence' | 'bullish_divergence' | 'none';
  net_bias: 'buying' | 'selling' | 'neutral';
}

// Master Types
export interface TradeDecision {
  direction: 'LONG' | 'SHORT' | 'NEUTRAL';
  confluence_score: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  entry_zone: { price_top: number; price_bottom: number };
  stop_loss: number;
  take_profit_1: number;
  take_profit_2: number;
  take_profit_3: number;
  risk_reward: number;
  invalidation: string;
  key_signals: string[];
  warnings: string[];
}

export interface FullAnalysis {
  timestamp: number;
  symbol: string;
  timeframe: string;
  decision: TradeDecision;
  narrative: string;
  ict: {
    orderBlocks: OrderBlock[];
    fvgs: FairValueGap[];
    breakers: BreakerBlock[];
    ote: OTEResult | null;
    killZones: KillZone[];
    sweeps: InducementSweep[];
  };
  smc: {
    structure: MarketStructure;
    premiumDiscount: PremiumDiscountZone | null;
    supplyDemand: SupplyDemandZone[];
    imbalances: Imbalance[];
    patterns: InstitutionalPattern[];
  };
  sr: {
    swingLevels: SwingLevel[];
    keyLevels: KeyLevelsResult;
    psychLevels: PsychologicalLevel[];
    trendLines: TrendLine[];
  };
  trap: {
    bullTraps: TrapSignal[];
    bearTraps: TrapSignal[];
    fakeouts: FakeoutSignal[];
    stopHunts: StopHuntSignal[];
    liquidityGrabs: LiquidityGrab[];
  };
  liquidity: {
    pools: LiquidityPool[];
    buySellLiquidity: BuySellLiquidity;
    voids: PriceVoid[];
    delta: CumulativeDelta;
  };
}
