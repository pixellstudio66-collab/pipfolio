## Plan

### 1. Make the calculator accurate and shared everywhere
- Replace the current simplified instrument logic with one authoritative calculation utility used by Quick Entry, Pro Entry, risk tools, analytics, and the certificate.
- Add a clear instrument specification table for Forex, JPY pairs, XAUUSD/Gold, XAGUSD/Silver, major indices, crypto, and common commodities.
- Calculate from real inputs only:
  - direction-aware P&L
  - pip/point distance
  - pip value per lot
  - gross P&L
  - fees/commission/swap if present
  - net P&L
  - planned R:R and realized R
  - margin using leverage, not hardcoded fake values
- Fix common symbol aliases like `XAUUSD`, `Gold`, `GOLD`, `EUR/USD`, `EURUSD`, `US100`, `NAS100`, `S&P 500`, etc.

### 2. Stop simulated account/certificate values
- Remove placeholder/simulated certificate numbers.
- Use the saved account balance from Risk Management only.
- Calculate equity as `account balance + net P&L` only when a real balance exists.
- Calculate margin from the instrument contract size and leverage setting; if leverage is not set yet, show `—` instead of fake margin.
- Add leverage/account fields where needed so the certificate can be accurate.

### 3. Fix Quick Entry and Pro Entry previews
- Use the same calculation function in both entry modes.
- Show the same pips, P&L, R:R, pip value, lot/contract interpretation, and account values before saving.
- Make Quick Entry support real entry/SL/TP/exit + screenshots without different math from Pro Entry.
- Ensure closed trades generate the certificate only after a real exit price is provided.

### 4. Rebuild the certificate to match your reference exactly
- Rework `TradeCard` to match the attached purple certificate layout as closely as possible:
  - centered card/certificate
  - top logo, `Closed Trade` pill, username
  - large `PROFIT` / `LOSS` headline and amount
  - Buy/Sell, lots, symbol chips
  - open price/time → close price/time
  - bottom Balance / Equity / Margin row
  - chart/candlestick background styling
- Keep the certificate generated from the trade’s real calculated analytics and account data only.
- Also add the overview certificate format from your second reference for trade analytics overview, using real journal statistics.

### 5. Add verification coverage for the math
- Add focused test cases or a local verification script for examples like:
  - XAUUSD buy `4464.91 → 4477.88`, `0.13 lots` should be about `$168.61` before fees
  - Forex non-JPY pairs
  - Forex JPY pairs
  - Silver
  - Indices/crypto point-based instruments
  - Long and short trades
- Validate that Quick Entry, Pro Entry, Risk Calculator, and certificate all call the same calculator.

### Technical details
- Main files to update:
  - `src/utils/pnlCalculator.ts`
  - `src/utils/tradeCalculations.ts`
  - `src/data/instruments.ts`
  - `src/components/QuickTradeEntry.tsx`
  - `src/pages/NewTrade.tsx`
  - `src/components/PositionSizerDialog.tsx`
  - `src/components/RiskCalculator.tsx`
  - `src/components/TradeCard.tsx`
  - `src/components/TradeShareDialog.tsx`
- If the current risk settings table does not store leverage, add a backend migration to store account leverage safely with RLS/grants.
- No fake analytics, no hardcoded certificate values; missing real data displays as `—`.