## Obsidian Edge — Slice 2 Build Plan

Four new modules built on the existing Liquid Obsidian Glass design system. Each module is a self-contained route wired into the reorganized sidebar. All calculations reuse the existing `pnlCalculator` / `tradeCalculations` utilities and pull from the existing `trades`, `risk_settings`, `journal_entries`, and `backtests` data. No fake numbers — missing data shows "—".

### 1. Executive Dashboard (`/dashboard` upgrade)
- **Command KPI Grid** — 8 glass cards with hover glow: Net Profit, Win Rate, Max Drawdown %, Sharpe, Sortino, Calmar, Expectancy, Profit Factor. Tabular numerals, delta vs previous period, sparkline.
- **Interactive Equity Curve** — Recharts area chart with brush/zoom, drawdown shaded region overlay, optional SPX benchmark line toggle, hover crosshair.
- **Heatmap Suite** — Day-of-week heatmap, month-of-year heatmap, session heatmap (Asia/London/NY), all with framer-motion staggered entry.
- Metrics computed in `src/utils/advancedMetrics.ts` (extend existing file with Sharpe/Sortino/Calmar).

### 2. Trade Replay Studio (`/replay/:tradeId` — new route, entry from TradeDetail)
- **Step-by-step timeline** — Entry → SL/TP moves → partial closes → exit, scrubbable with a range slider.
- **Risk timeline** — Live R-multiple + open PnL curve syncing with the scrubber.
- **Screenshot scrubber** — If trade has multiple attached screenshots, cross-fades in sync with playback.
- **Mistake review mode** — Overlay pins ("Late entry", "Moved SL", "Cut winner early") the user can toggle on/off per timestamp; annotations saved to a new `trade_annotations` table.
- Playback controls: play/pause, speed (0.5x/1x/2x), reset.

### 3. AI Coach (`/ai-coach` — rename existing AI Insights entry)
- **Auto-suggested insights** — On mount, calls the existing `analyze-trades` edge function against the user's last 30 closed trades and shows 3–5 coaching cards (strengths, leaks, next focus).
- **Guided journaling** — After picking a recent trade, coach walks through: confidence (1–10 slider), disposition (chip selector: Calm / FOMO / Revenge / Tilted / Focused), what worked, what didn't, one rule to reinforce. Saves to `journal_entries` linked to the trade.
- **Reflection chat** — Free natural-language chat with streaming responses; full trade + rule context injected as system prompt. Uses Lovable AI Gateway (`google/gemini-2.5-flash`).

### 4. Prop Firm Tracker + Risk Command Center (`/risk-command` — new, sidebar under Risk & Settings)
- **Prop Firm Tracker** — Table of active challenges (name, size, phase, profit target %, max daily DD, max overall DD, days remaining). Live gauges: Profit Target progress ring, Daily DD gauge, Overall DD gauge — colored green/amber/red as thresholds approach.
- **Position Sizing Calculator** — Uses account balance + risk % + instrument + SL distance → lots + $ risk + margin required (leverage-aware, reuses `pnlCalculator`).
- **Risk/Reward Calculator** — Entry/SL/TP → planned R, breakeven win rate, expectancy at various win rates.
- **Monte Carlo Simulation** — Uses user's historical win rate + avg win + avg loss; runs 1,000 simulated 100-trade sequences; renders equity fan chart (p5/p50/p95) + risk of ruin %, max DD distribution histogram. Runs client-side in a worker to keep UI smooth.
- Adds `prop_firm_challenges` table (RLS + grants) for tracker persistence.

### Technical details
- **New files**:
  - `src/pages/TradeReplayStudio.tsx`, `src/pages/AICoach.tsx`, `src/pages/RiskCommand.tsx`
  - `src/components/dashboard/CommandKPIGrid.tsx`, `InteractiveEquityCurve.tsx`, `HeatmapSuite.tsx`
  - `src/components/replay/{PlaybackControls,RiskTimeline,ScreenshotScrubber,AnnotationLayer}.tsx`
  - `src/components/coach/{InsightCards,GuidedJournalWizard,ReflectionChat}.tsx`
  - `src/components/risk/{PropFirmTracker,PositionSizer,RRCalculator,MonteCarloSim}.tsx`
  - `src/workers/monteCarlo.worker.ts`
- **Extend**: `src/utils/advancedMetrics.ts` with Sharpe/Sortino/Calmar. `src/pages/Dashboard.tsx` swaps in new KPI grid + equity curve + heatmaps.
- **Migrations**: `trade_annotations` (user_id, trade_id, timestamp_ms, kind, note), `prop_firm_challenges` (user_id, name, account_size, phase, profit_target_pct, max_daily_dd_pct, max_total_dd_pct, start_date, end_date, current_balance). Both with RLS `auth.uid() = user_id` and `GRANT SELECT,INSERT,UPDATE,DELETE ... TO authenticated`.
- **Edge function**: reuse `analyze-trades` for AI Coach insights; new `ai-coach-chat` streaming function for reflection chat.
- **Routing**: add routes in `src/App.tsx`; sidebar entries in `NotionSidebar.tsx` (AI Coach under Intelligence, Risk Command under Risk & Settings, Replay accessed from TradeDetail action).

### Scope note
This is a large slice — expect it to land across this turn and one follow-up for polish (worker perf, streaming chat wiring, benchmark data source). Confirm and I'll start building; otherwise tell me which of the 4 modules to prioritize first.
