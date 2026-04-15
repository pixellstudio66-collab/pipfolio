import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Brain, TrendingUp, BarChart3, Zap, Target, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";

interface Strategy {
  id: number;
  name: string;
  type: string;
  markets: string[];
  timeframes: string[];
  description: string;
  blueprint: string;
}

const TYPE_COLORS: Record<string, string> = {
  SMC: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  Trend: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  Breakout: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  Scalp: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  Reversal: "bg-rose-500/20 text-rose-300 border-rose-500/30",
  Swing: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  News: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  Options: "bg-pink-500/20 text-pink-300 border-pink-500/30",
  MTF: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
};

const STRATEGIES: Strategy[] = [
  { id: 1, name: "ICT Optimal Trade Entry (OTE)", type: "SMC", markets: ["Forex", "Indices"], timeframes: ["15m", "1H", "4H"],
    description: "Fibonacci retracement into institutional order blocks for precision entries.",
    blueprint: "## ICT Optimal Trade Entry (OTE)\n\n### Setup Conditions\n- Identify a clear market structure shift (BOS/CHoCH)\n- Wait for price to retrace into the 62–79% Fibonacci zone (OTE zone)\n- Look for an order block within or near the OTE zone\n\n### Entry Trigger\n- Bullish engulfing or displacement candle off the OTE + OB confluence\n- Confirmation via lower timeframe (1m–5m) market structure shift\n\n### Stop Loss\n- Below the order block low (bullish) or above OB high (bearish)\n\n### Take Profit\n- TP1: Previous swing high/low\n- TP2: -27% Fibonacci extension\n- TP3: Next liquidity pool\n\n### Risk Management\n- Risk 1–2% per trade\n- Minimum 1:3 RRR\n\n### Best Markets\nForex majors, US30, NAS100\n\n### Best Timeframes\n15m entry with 1H/4H bias" },
  { id: 2, name: "SMC Order Block Reversal", type: "SMC", markets: ["Forex", "Crypto", "Indices"], timeframes: ["1H", "4H"],
    description: "Identify institutional order blocks for high-probability reversals.",
    blueprint: "## SMC Order Block Reversal\n\n### Setup\n- Identify a significant swing high/low with displacement\n- Mark the last up-candle before a bearish move (or vice versa) as the OB\n- Wait for price to return to the OB zone\n\n### Entry\n- Limit order at the OB zone or market entry on LTF confirmation\n\n### Stop Loss\n- Beyond the OB wick\n\n### Take Profit\n- TP1: Opposite liquidity level\n- TP2: Next OB or imbalance fill\n\n### Risk: 1-2% per trade, min 1:3 RRR" },
  { id: 3, name: "London Breakout", type: "Breakout", markets: ["Forex"], timeframes: ["15m", "30m"],
    description: "Trade the initial volatility breakout at London session open.",
    blueprint: "## London Breakout\n\n### Setup\n- Mark the high/low of Asian session (00:00–07:00 GMT)\n- Wait for London open (07:00–08:00 GMT)\n\n### Entry\n- Buy on break above Asian high + 5 pip buffer\n- Sell on break below Asian low - 5 pip buffer\n\n### Stop Loss\n- Opposite end of Asian range\n\n### Take Profit\n- TP1: 1x Asian range width\n- TP2: 1.5x Asian range width\n\n### Best on GBP, EUR pairs" },
  { id: 4, name: "New York Kill Zone Scalp", type: "Scalp", markets: ["Forex", "Indices"], timeframes: ["1m", "5m", "15m"],
    description: "High-probability scalps during NY session overlap.",
    blueprint: "## NY Kill Zone Scalp\n\n### Setup\n- Trade only during 12:00–15:00 GMT (NY Kill Zone)\n- Identify HTF bias from 4H/1H structure\n- Wait for liquidity sweep of session high/low\n\n### Entry\n- After sweep, enter on LTF market structure shift\n\n### Stop Loss\n- Above/below the swept liquidity level\n\n### Take Profit\n- TP1: Session midpoint\n- TP2: Opposite session extreme\n\n### Risk: 0.5-1% per scalp" },
  { id: 5, name: "Moving Average Crossover Trend Follow", type: "Trend", markets: ["Forex", "Stocks", "Crypto"], timeframes: ["1H", "4H", "Daily"],
    description: "Classic 50 EMA / 200 EMA crossover system for trend following.",
    blueprint: "## MA Crossover Trend Follow\n\n### Setup\n- Apply 50 EMA and 200 EMA\n- Golden Cross: 50 EMA crosses above 200 EMA = bullish\n- Death Cross: 50 EMA crosses below 200 EMA = bearish\n\n### Entry\n- After crossover, enter on first pullback to 50 EMA\n\n### Stop Loss\n- Below the 200 EMA or recent swing low\n\n### Take Profit\n- Trail with 50 EMA\n- Or fixed 2:1 RRR\n\n### Works best in trending markets, avoid ranging conditions" },
  { id: 6, name: "RSI Divergence Reversal", type: "Reversal", markets: ["Forex", "Stocks", "Crypto"], timeframes: ["1H", "4H"],
    description: "Hidden and regular divergence on RSI for reversals.",
    blueprint: "## RSI Divergence Reversal\n\n### Setup\n- Price makes new high/low but RSI does NOT confirm\n- Regular divergence: counter-trend reversal\n- Hidden divergence: trend continuation\n\n### Entry\n- Confirmation candle (engulfing, pin bar) at divergence point\n\n### Stop Loss\n- Beyond the divergence swing point\n\n### Take Profit\n- Previous structure level\n- 1:2 minimum RRR" },
  { id: 7, name: "Breakout + Retest", type: "Breakout", markets: ["All"], timeframes: ["15m", "1H", "4H"],
    description: "Trade confirmed structure breakouts after retest.",
    blueprint: "## Breakout + Retest\n\n### Setup\n- Identify a clear structure level (support/resistance)\n- Wait for a decisive break with volume/displacement\n- Wait for price to retest the broken level\n\n### Entry\n- On the retest, enter with confirmation candle\n\n### Stop Loss\n- Beyond the retest wick\n\n### Take Profit\n- Measured move (distance of previous range)\n- Or next key level" },
  { id: 8, name: "Fair Value Gap (FVG) Fill", type: "SMC", markets: ["Forex", "Indices", "Crypto"], timeframes: ["5m", "15m", "1H"],
    description: "ICT-based gaps filled before continuation.",
    blueprint: "## Fair Value Gap Fill\n\n### Setup\n- Identify 3-candle pattern where middle candle is displacement\n- Gap between candle 1 high and candle 3 low = FVG\n- Wait for price to return and fill 50% of the gap\n\n### Entry\n- Limit order at 50% of FVG or market entry on reaction\n\n### Stop Loss\n- Beyond the full FVG range\n\n### Take Profit\n- Next liquidity level or structure point" },
  { id: 9, name: "Supply and Demand Zone Trading", type: "Reversal", markets: ["All"], timeframes: ["1H", "4H", "Daily"],
    description: "Institutional supply/demand zone entries.",
    blueprint: "## Supply & Demand Zones\n\n### Setup\n- Identify strong moves away from a consolidation (base)\n- Mark the base as supply (drop-base-drop) or demand (rally-base-rally)\n- Fresh zones only (untested)\n\n### Entry\n- Limit order at zone edge or enter on LTF confirmation\n\n### Stop Loss\n- Beyond the zone\n\n### Take Profit\n- Opposite zone or 1:3 RRR minimum" },
  { id: 10, name: "VWAP Mean Reversion", type: "Scalp", markets: ["Stocks", "Indices"], timeframes: ["5m", "15m"],
    description: "Price reversion to VWAP intraday.",
    blueprint: "## VWAP Mean Reversion\n\n### Setup\n- Apply VWAP indicator\n- Wait for price to extend 2+ standard deviations from VWAP\n- Look for exhaustion signals (doji, pinbar)\n\n### Entry\n- Fade the extension back towards VWAP\n\n### Stop Loss\n- Beyond the extension extreme\n\n### Take Profit\n- VWAP itself, or VWAP + opposite band" },
  { id: 11, name: "Opening Range Breakout (ORB)", type: "Breakout", markets: ["Stocks", "Indices", "Futures"], timeframes: ["5m", "15m"],
    description: "First 15/30 min range breakout for indices & stocks.",
    blueprint: "## Opening Range Breakout\n\n### Setup\n- Mark high/low of first 15 or 30 minutes after market open\n- Wait for a break above or below the range\n\n### Entry\n- Buy above range high, sell below range low\n- Use limit order or market order on break\n\n### Stop Loss\n- Opposite side of opening range\n\n### Take Profit\n- 1x, 1.5x, 2x the opening range width" },
  { id: 12, name: "Fibonacci Golden Zone Pullback", type: "Trend", markets: ["All"], timeframes: ["1H", "4H"],
    description: "61.8%–78.6% pullback entries in trending markets.",
    blueprint: "## Fib Golden Zone Pullback\n\n### Setup\n- Identify a strong impulsive move\n- Draw Fibonacci from swing low to swing high (or vice versa)\n- Wait for pullback into 61.8%–78.6% zone\n\n### Entry\n- Confirmation candle in the golden zone\n\n### Stop Loss\n- Below/above the 78.6% level\n\n### Take Profit\n- TP1: Previous high/low\n- TP2: -27% extension\n- TP3: -61.8% extension" },
  { id: 13, name: "Engulfing Candle Reversal", type: "Reversal", markets: ["All"], timeframes: ["1H", "4H", "Daily"],
    description: "Bullish/bearish engulfing at key levels.",
    blueprint: "## Engulfing Candle Reversal\n\n### Setup\n- Price reaches a key support/resistance, supply/demand zone\n- A bullish or bearish engulfing candle forms\n\n### Entry\n- Enter at the close of the engulfing candle\n\n### Stop Loss\n- Beyond the engulfing candle wick\n\n### Take Profit\n- Next key level or 1:2+ RRR" },
  { id: 14, name: "Liquidity Sweep + Reversal", type: "SMC", markets: ["Forex", "Crypto", "Indices"], timeframes: ["5m", "15m", "1H"],
    description: "Stop hunt above/below key highs/lows before reversal.",
    blueprint: "## Liquidity Sweep + Reversal\n\n### Setup\n- Identify equal highs/lows or obvious liquidity pools\n- Wait for price to sweep above/below these levels\n- Look for immediate reversal and displacement\n\n### Entry\n- After the sweep, enter on LTF market structure shift\n\n### Stop Loss\n- Beyond the sweep wick\n\n### Take Profit\n- Opposite liquidity pool or internal structure" },
  { id: 15, name: "Trend Line Bounce", type: "Trend", markets: ["All"], timeframes: ["15m", "1H", "4H"],
    description: "Dynamic support/resistance trend line re-entries.",
    blueprint: "## Trend Line Bounce\n\n### Setup\n- Draw trend line connecting 2+ swing lows (uptrend) or highs (downtrend)\n- Wait for price to pull back to the trend line (3rd+ touch)\n\n### Entry\n- Confirmation candle at the trend line\n\n### Stop Loss\n- Below/above the trend line by 1 ATR\n\n### Take Profit\n- Previous swing high/low or measured move" },
  { id: 16, name: "Inside Bar Momentum Breakout", type: "Breakout", markets: ["All"], timeframes: ["1H", "4H", "Daily"],
    description: "Inside bar compression breakout trades.",
    blueprint: "## Inside Bar Breakout\n\n### Setup\n- Identify an inside bar (bar within previous bar's range)\n- Indicates compression and upcoming volatility\n\n### Entry\n- Buy above mother bar high, sell below mother bar low\n\n### Stop Loss\n- Opposite side of mother bar\n\n### Take Profit\n- 1.5–2x the mother bar range" },
  { id: 17, name: "News Trading Fade", type: "News", markets: ["Forex", "Indices"], timeframes: ["5m", "15m"],
    description: "Fade overextended moves after high-impact news events.",
    blueprint: "## News Trading Fade\n\n### Setup\n- Wait for high-impact news release (NFP, CPI, FOMC)\n- Let the initial spike play out (5-15 minutes)\n- Look for exhaustion and reversal signals\n\n### Entry\n- Fade the spike after confirmation of reversal\n\n### Stop Loss\n- Beyond the news spike extreme\n\n### Take Profit\n- Pre-news level or 50% of spike range\n\n### ⚠️ High risk - use half position size" },
  { id: 18, name: "Crypto Market Structure Shift", type: "SMC", markets: ["Crypto"], timeframes: ["15m", "1H", "4H"],
    description: "BOS/CHOCH based entries in crypto markets.",
    blueprint: "## Crypto Market Structure Shift\n\n### Setup\n- Identify current trend direction via swing structure\n- Wait for a Break of Structure (BOS) for continuation\n- Or Change of Character (CHoCH) for reversal\n\n### Entry\n- After BOS/CHoCH, enter on pullback to order block or FVG\n\n### Stop Loss\n- Beyond the structure point that was broken\n\n### Take Profit\n- Next major liquidity pool\n- Use BTC correlation for altcoin entries" },
  { id: 19, name: "Options Premium Selling at Key Levels", type: "Options", markets: ["Stocks", "Indices"], timeframes: ["Daily", "Weekly"],
    description: "Sell options at supply/demand zones for premium collection.",
    blueprint: "## Options Premium Selling\n\n### Setup\n- Identify strong supply/demand zones on higher timeframes\n- Sell call spreads at supply zones\n- Sell put spreads at demand zones\n\n### Entry\n- Sell when price approaches the zone with 30-45 DTE\n- Choose strikes at or beyond the zone\n\n### Risk Management\n- Define max loss with spreads\n- Position size: max 2-5% of account per trade\n\n### Take Profit\n- 50% of premium collected, then close" },
  { id: 20, name: "Multi-Timeframe Confluence Entry", type: "MTF", markets: ["All"], timeframes: ["All"],
    description: "HTF bias + LTF entry trigger system.",
    blueprint: "## Multi-Timeframe Confluence\n\n### Setup\n- HTF (Daily/4H): Determine bias direction\n- MTF (1H): Identify key levels, OB, FVG\n- LTF (15m/5m): Execute entry with precision\n\n### Entry Rules\n- All 3 timeframes must align\n- HTF bias → MTF level → LTF trigger\n\n### Stop Loss\n- Based on LTF structure\n\n### Take Profit\n- Based on MTF/HTF levels\n\n### This is the highest-probability approach combining multiple confirmations" },
];

const StrategyCard = ({ strategy, onClick }: { strategy: Strategy; onClick: () => void }) => (
  <Card
    className="p-5 bg-card/60 backdrop-blur-xl border-border/40 hover:border-primary/40 transition-all cursor-pointer group"
    onClick={onClick}
  >
    <div className="flex items-start justify-between mb-3">
      <Badge variant="outline" className={TYPE_COLORS[strategy.type] || ""}>{strategy.type}</Badge>
      <span className="text-xs text-muted-foreground">#{strategy.id}</span>
    </div>
    <h3 className="font-semibold text-sm mb-2 group-hover:text-primary transition-colors">{strategy.name}</h3>
    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{strategy.description}</p>
    <div className="flex flex-wrap gap-1">
      {strategy.markets.map(m => (
        <Badge key={m} variant="secondary" className="text-[10px] py-0">{m}</Badge>
      ))}
      {strategy.timeframes.map(t => (
        <Badge key={t} variant="outline" className="text-[10px] py-0">{t}</Badge>
      ))}
    </div>
  </Card>
);

const StrategyLibraryContent = () => {
  const [selected, setSelected] = useState<Strategy | null>(null);
  const [filter, setFilter] = useState<string>("All");
  const { isCollapsed } = useSidebarState();
  const navigate = useNavigate();
  const sidebarWidth = isCollapsed ? "64px" : "256px";

  const types = ["All", ...Array.from(new Set(STRATEGIES.map(s => s.type)))];
  const filtered = filter === "All" ? STRATEGIES : STRATEGIES.filter(s => s.type === filter);

  const chatAboutStrategy = (strategy: Strategy) => {
    navigate("/ai-panel");
    // The user can type their question about the strategy in the chat
  };

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <div className="border-b border-border/50 bg-card/60 backdrop-blur-xl px-6 py-4">
          <h1 className="text-2xl font-bold">📚 Strategy Library</h1>
          <p className="text-sm text-muted-foreground">20 pre-built trading strategies with full blueprints</p>
        </div>

        <div className="p-6 max-w-7xl mx-auto">
          {/* Type filters */}
          <div className="flex flex-wrap gap-2 mb-6">
            {types.map(t => (
              <Badge
                key={t}
                variant={filter === t ? "default" : "outline"}
                className="cursor-pointer transition-colors"
                onClick={() => setFilter(t)}
              >
                {t}
              </Badge>
            ))}
          </div>

          {/* Strategy grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(s => (
              <StrategyCard key={s.id} strategy={s} onClick={() => setSelected(s)} />
            ))}
          </div>
        </div>

        {/* Blueprint modal */}
        <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {selected?.name}
                <Badge variant="outline" className={TYPE_COLORS[selected?.type || ""] || ""}>{selected?.type}</Badge>
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[55vh] pr-4">
              <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                {selected?.blueprint}
              </div>
            </ScrollArea>
            <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
              <Button onClick={() => { setSelected(null); chatAboutStrategy(selected!); }} className="gap-2">
                <Brain className="h-4 w-4" /> Chat with AI Strategist <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

const StrategyLibrary = () => (
  <SidebarStateProvider>
    <StrategyLibraryContent />
  </SidebarStateProvider>
);

export default StrategyLibrary;
