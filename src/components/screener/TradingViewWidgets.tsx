import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Maximize2, Minimize2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Generic TV widget embedder
function TVWidget({
  scriptSrc,
  config,
  height,
  className = "",
}: {
  scriptSrc: string;
  config: Record<string, any>;
  height: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const wrapper = document.createElement("div");
    wrapper.className = "tradingview-widget-container__widget";
    wrapper.style.height = `${height}px`;
    wrapper.style.width = "100%";

    const script = document.createElement("script");
    script.src = scriptSrc;
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify(config);

    containerRef.current.appendChild(wrapper);
    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [scriptSrc, JSON.stringify(config), height]);

  return (
    <div
      ref={containerRef}
      className={`tradingview-widget-container overflow-hidden ${className}`}
      style={{ height: `${height}px`, width: "100%" }}
    />
  );
}

function WidgetCard({
  title,
  badge,
  children,
  fullscreenable = true,
}: {
  title: string;
  badge?: string;
  children: (isFullscreen: boolean) => React.ReactNode;
  fullscreenable?: boolean;
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  return (
    <AnimatePresence>
      <motion.div
        layout
        className={
          isFullscreen
            ? "fixed inset-0 z-[100] bg-background p-0 flex flex-col"
            : ""
        }
      >
        <Card
          className={`bg-card/60 backdrop-blur border-border/40 overflow-hidden flex flex-col ${
            isFullscreen ? "h-full rounded-none border-0" : ""
          }`}
        >
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/30">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold">{title}</h3>
              {badge && (
                <Badge variant="outline" className="text-[9px]">
                  {badge}
                </Badge>
              )}
            </div>
            {fullscreenable && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setIsFullscreen(!isFullscreen)}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </Button>
            )}
          </div>
          <div className="flex-1 min-h-0">{children(isFullscreen)}</div>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}

export function TickerTapeWidget() {
  return (
    <TVWidget
      scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js"
      height={46}
      config={{
        symbols: [
          { proName: "BITSTAMP:BTCUSD", title: "Bitcoin" },
          { proName: "BITSTAMP:ETHUSD", title: "Ethereum" },
          { proName: "BINANCE:SOLUSDT", title: "Solana" },
          { proName: "FX:EURUSD", title: "EUR/USD" },
          { proName: "FX:GBPUSD", title: "GBP/USD" },
          { proName: "FX:USDJPY", title: "USD/JPY" },
          { proName: "FOREXCOM:SPXUSD", title: "S&P 500" },
          { proName: "FOREXCOM:DJI", title: "Dow Jones" },
          { proName: "TVC:GOLD", title: "Gold" },
          { proName: "TVC:USOIL", title: "Crude Oil" },
        ],
        showSymbolLogo: true,
        isTransparent: true,
        displayMode: "adaptive",
        colorTheme: "dark",
        locale: "en",
      }}
    />
  );
}

export function StockHeatmapWidget() {
  return (
    <WidgetCard title="Stock Heatmap" badge="S&P 500">
      {(isFullscreen) => (
        <TVWidget
          scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-stock-heatmap.js"
          height={isFullscreen ? window.innerHeight - 52 : 500}
          config={{
            exchanges: [],
            dataSource: "SPX500",
            grouping: "sector",
            blockSize: "market_cap_basic",
            blockColor: "change",
            locale: "en",
            symbolUrl: "",
            colorTheme: "dark",
            hasTopBar: true,
            isDataSetEnabled: true,
            isZoomEnabled: true,
            hasSymbolTooltip: true,
            isMonoSize: false,
            width: "100%",
            height: "100%",
          }}
        />
      )}
    </WidgetCard>
  );
}

export function CryptoHeatmapWidget() {
  return (
    <WidgetCard title="Crypto Heatmap" badge="TOP 100">
      {(isFullscreen) => (
        <TVWidget
          scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-crypto-coins-heatmap.js"
          height={isFullscreen ? window.innerHeight - 52 : 500}
          config={{
            dataSource: "Crypto",
            blockSize: "market_cap_calc",
            blockColor: "change",
            locale: "en",
            symbolUrl: "",
            colorTheme: "dark",
            hasTopBar: true,
            isDataSetEnabled: true,
            isZoomEnabled: true,
            hasSymbolTooltip: true,
            isMonoSize: false,
            width: "100%",
            height: "100%",
          }}
        />
      )}
    </WidgetCard>
  );
}

export function ForexHeatmapWidget() {
  return (
    <WidgetCard title="Forex Heat Map" badge="CURRENCIES">
      {(isFullscreen) => (
        <TVWidget
          scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-forex-heat-map.js"
          height={isFullscreen ? window.innerHeight - 52 : 400}
          config={{
            currencies: ["EUR", "USD", "JPY", "GBP", "CHF", "AUD", "CAD", "NZD"],
            isTransparent: true,
            colorTheme: "dark",
            locale: "en",
            width: "100%",
            height: "100%",
          }}
        />
      )}
    </WidgetCard>
  );
}

export function EconomicCalendarWidget() {
  return (
    <WidgetCard title="Economic Calendar" badge="EVENTS">
      {(isFullscreen) => (
        <TVWidget
          scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-events.js"
          height={isFullscreen ? window.innerHeight - 52 : 450}
          config={{
            colorTheme: "dark",
            isTransparent: true,
            width: "100%",
            height: "100%",
            locale: "en",
            importanceFilter: "-1,0,1",
            countryFilter: "us,eu,gb,jp,au,ca,ch,nz",
          }}
        />
      )}
    </WidgetCard>
  );
}

export function MarketOverviewWidget() {
  return (
    <WidgetCard title="Market Overview" badge="GLOBAL">
      {(isFullscreen) => (
        <TVWidget
          scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js"
          height={isFullscreen ? window.innerHeight - 52 : 450}
          config={{
            colorTheme: "dark",
            dateRange: "12M",
            showChart: true,
            locale: "en",
            isTransparent: true,
            showSymbolLogo: true,
            showFloatingTooltip: true,
            width: "100%",
            height: "100%",
            tabs: [
              {
                title: "Indices",
                symbols: [
                  { s: "FOREXCOM:SPXUSD", d: "S&P 500" },
                  { s: "FOREXCOM:DJI", d: "Dow 30" },
                  { s: "PEPPERSTONE:NAS100", d: "Nasdaq 100" },
                  { s: "PEPPERSTONE:UK100", d: "FTSE 100" },
                  { s: "PEPPERSTONE:GER40", d: "DAX 40" },
                ],
              },
              {
                title: "Forex",
                symbols: [
                  { s: "FX:EURUSD", d: "EUR/USD" },
                  { s: "FX:GBPUSD", d: "GBP/USD" },
                  { s: "FX:USDJPY", d: "USD/JPY" },
                  { s: "FX:AUDUSD", d: "AUD/USD" },
                  { s: "FX:USDCAD", d: "USD/CAD" },
                ],
              },
              {
                title: "Crypto",
                symbols: [
                  { s: "BITSTAMP:BTCUSD", d: "Bitcoin" },
                  { s: "BITSTAMP:ETHUSD", d: "Ethereum" },
                  { s: "BINANCE:SOLUSDT", d: "Solana" },
                  { s: "BINANCE:BNBUSDT", d: "BNB" },
                  { s: "BINANCE:XRPUSDT", d: "XRP" },
                ],
              },
              {
                title: "Commodities",
                symbols: [
                  { s: "TVC:GOLD", d: "Gold" },
                  { s: "TVC:SILVER", d: "Silver" },
                  { s: "TVC:USOIL", d: "Crude Oil" },
                  { s: "TVC:PLATINUM", d: "Platinum" },
                  { s: "TVC:COPPER", d: "Copper" },
                ],
              },
            ],
          }}
        />
      )}
    </WidgetCard>
  );
}

export function TimelineWidget() {
  return (
    <WidgetCard title="Market News" badge="TIMELINE">
      {(isFullscreen) => (
        <TVWidget
          scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-timeline.js"
          height={isFullscreen ? window.innerHeight - 52 : 450}
          config={{
            feedMode: "all_symbols",
            isTransparent: true,
            displayMode: "regular",
            width: "100%",
            height: "100%",
            colorTheme: "dark",
            locale: "en",
          }}
        />
      )}
    </WidgetCard>
  );
}
