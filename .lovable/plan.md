## Goal

Build a new **Journal D&E Dashboard** at `/journal-de` that is *the* place every journaled trade lives — each entry showing its chart(s), screenshots, entry/exit/SL/TP markers, P&L, AI review, and grade. Then layer the elite features you prioritized on top.

Because the full 20-feature list is a multi-week program, I'll ship it in phases. Phase 1 gives you the visible dashboard + workflow you asked for. Phases 2–4 layer in the "top 5" elite features you called out (Replay, Trade Doctor, Trade DNA, Behavioral, Setup Finder). Anything from the 20-feature list not in the top 5 goes into a backlog we can pull from later.

---

## Phase 1 — Journal D&E Dashboard (this turn)

Route: `/journal-de`  (kept alongside existing `/journal`, doesn't break current flow)

Layout:
```text
┌──────────────────────────────────────────────────────────┐
│ Header: total trades · win rate · net P&L · avg grade    │
├───────────────┬──────────────────────────────────────────┤
│ Filters       │  Trade Card Grid (masonry / responsive)  │
│ - date range  │                                          │
│ - instrument  │  ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│ - session     │  │ XAUUSD   │ │ EURUSD   │ │ NAS100   │  │
│ - grade       │  │ 12 Jun   │ │ 09 Jun   │ │ 05 Jun   │  │
│ - result      │  │ [chart]  │ │ [chart]  │ │ [chart]  │  │
│ - has-chart   │  │ +$342    │ │ -$118    │ │ +$890    │  │
│               │  │ A · 2.1R │ │ C · -1R  │ │ A+ · 3R  │  │
│               │  └──────────┘ └──────────┘ └──────────┘  │
└───────────────┴──────────────────────────────────────────┘
```

Each **Journal Trade Card** shows:
- Instrument + date + session badge
- **Chart image** (before screenshot) with entry/exit/SL/TP overlay markers rendered as CSS badges
- After-screenshot toggle
- P&L, %, R:R, grade pill
- Strategy / emotion tags
- One-line AI verdict (from existing `aiIntelligence.ts`)
- Click → opens existing `/journal/:id` detail (already has full workflow)

Files to add/edit:
- **new** `src/pages/JournalDE.tsx` — page + filters + grid
- **new** `src/components/journal/JournalTradeCard.tsx` — the card
- **new** `src/components/journal/ChartMarkerOverlay.tsx` — SL/TP/entry/exit overlay on screenshot
- **edit** `src/App.tsx` — add `/journal-de` route (lazy)
- **edit** `src/components/dashboard/NotionSidebar.tsx` — sidebar link "Journal D&E"

Also fixed this turn:
- **Runtime error** `useContext` null from `next-themes` — caused by ThemeProvider not wrapping the tree in a code path (likely ErrorBoundary fallback or lazy-route). Wrap the app root correctly and add a defensive guard.

---

## Phase 2 — AI Trade Doctor + Trade DNA (next turn)

- `analyze-trades` edge function extended with per-trade doctor prompt returning: `{ why_won, why_lost, mistake, improvement, score }` — stored in `ai_insights` with `insight_type='trade_doctor'` keyed by `trade_id`.
- New `TradeDoctorCard` on journal detail + on the D&E card (expandable).
- **Trade DNA** page `/trade-dna`: aggregates best/worst by session, symbol, setup, day-of-week, streak-context. Uses existing trade data — pure client compute + one AI narrative call.

## Phase 3 — Smart Replay Engine (turn after)

Extend existing `/replay/:id` (`TradeReplayStudio.tsx`) with modes: Practice, Exam, Blind (hide future candles), Challenge. Score decisions vs. actual outcome.

## Phase 4 — Behavioral Detection + AI Setup Finder

- Behavioral engine builds on existing `useTradeAlerts` + `aiIntelligence.ts` tilt detection — expanded to FOMO, revenge, overtrading, SL-moving, averaging-down using timestamps/size deltas.
- Setup Finder: ranks `strategy_tag` groups by expectancy, win rate, Sharpe, consistency; surfaces top setups without manual tagging by clustering notes with embeddings.

## Backlog (from your 20-list, not in top 5)

Emotional Intelligence Tracking, Setup Marketplace, Execution Quality Score, Institutional Analytics (Kelly/Sharpe/Sortino/Monte Carlo — partly exists in `advancedMetrics.ts`), Prop Firm Dashboard (exists as `PropFirmTracker`), Market Context Engine, Personal Trading OS, Drawdown Recovery, Heat Maps (exists), TradingView-level page, AI Risk Manager, Hedge Fund PDF (partly exists in `generate-report`).

---

## Technical notes

- No DB migration needed for Phase 1 — reuses `trades`, `trade-screenshots` bucket (signed URLs via existing `TradeScreenshot`).
- Marker overlay computes % positions from price range in the screenshot's implied Y-axis; where no OHLC data exists, we render markers as a legend strip below the image instead of on it.
- Route is lazy-loaded; grid virtualizes after 60 cards.
- Every new fetch uses the existing `useTrades` hook — no duplicate queries.

## What ships this turn

Only Phase 1 + the runtime-error fix. Reply "go" and I'll build it; say "also do Phase 2" (etc.) to bundle more into this turn.
