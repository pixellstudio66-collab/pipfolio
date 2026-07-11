
# Pipfolio — Institutional Trading OS Rebuild

Full redesign + new modules. Delivered in 3 slices so each is reviewable and shippable.

## Design system (applied globally)

- Background `#09090B`, surface `#0F0F12`, elevated `#141418`
- Primary accent `#8B5CF6`, glow `#A855F7`
- Profit `#10B981`, loss `#EF4444`, neutral `#94A3B8`
- Glass card: `bg-white/[0.02]` + `border-white/[0.06]` + `backdrop-blur-xl` + inner highlight + soft violet outer shadow on hover
- Fonts: Inter (body) + Instrument Serif for hero numerics (kpi-num class)
- Motion: Framer Motion — stagger 0.04s, `[0.22,1,0.36,1]` easing, hover `y:-3`
- All tokens in `src/index.css` + `tailwind.config.ts`; components use semantic classes only

## Branding

Rename UI from "Lucerra Lab" → **Pipfolio** everywhere (sidebar logo, header, landing, auth, page titles, meta). Keep tagline "Trade Like a System. Think Like a Pro."

---

## Slice 1 — Shell rebrand + Dashboard redesign

**Files**
- `src/index.css`, `tailwind.config.ts` — new token layer, glass utilities, kpi-num class
- `src/components/dashboard/NotionSidebar.tsx` — Pipfolio logo, reorganized nav (Dashboard, Analytics group [Performance/Reports/Advanced Reports/Day View], Strategies, Trade Replay, Web Terminal, Trades, Journal, **AI Intelligence**, **Progress Tracker**, **Leaderboard**, Broker Hub, Settings), premium collapsed/mobile drawer
- `src/components/dashboard/DashboardHeader.tsx` — broker chip, notification bell, theme toggle, avatar dropdown matching screenshot #4
- `src/pages/Dashboard.tsx` — REPLACE with new 3-row layout:
  - Row 1: Today P&L / Current Balance / Total P&L (large glass cards)
  - Row 2: Streak / Profit Factor / Biggest Win / Best Day
  - Row 3: Trade Score radar (Recharts) + Trading Activity heatmap (year grid) with legend
  - Row 4: KPI strip (Drawdown, Win Rate, Avg RR, Largest Loss, Worst Day, Longest Streak)
  - Row 5: Interactive equity curve (keep existing) + Recent Trades table + Open Positions + AI Insights widget
- Keep old dashboard sections mounted below new one under a collapsible "Legacy view" (per prior request)

## Slice 2 — AI Intelligence Center (`/ai-intelligence`)

New page `src/pages/AIIntelligence.tsx` with 7 tabs (top pill nav matching screenshot #4):

1. **Overview** — Trader Score gauge, top 3 patterns, recent AI notes
2. **Behavioral Score** — Radar (Discipline / Consistency / Risk / Execution / Patience / Focus / Psychology) computed client-side from trades + `trade_grade` + `emotion_tag`; progress trends line
3. **Weekly Summary** — Week picker, KPI quad (P&L / Trades / Win Rate / PF), Win/Loss breakdown, Highlights, Patterns, AI Weekly Analysis (edge function `ai-weekly-summary`)
4. **Patterns** — Auto-detected from trade history: revenge trading, overtrading, FOMO, early/late exits, session/day-of-week weaknesses. Rule-based detector in `src/utils/patternDetection.ts` + AI narrative overlay
5. **Trade DNA** — Classify trader type (scalper/swing/momentum/breakout/mean-reversion) from hold-time distribution, RR profile, session skew. Strengths/weaknesses/blind spots panels
6. **Tilt Warning** — Real-time tilt score from last 10 trades (loss streak, size escalation, hold-time compression, session drift). Traffic-light banner + "Risk Lockdown" toggle (persisted in `risk_settings`)
7. **AI Coach** — Reuse existing `ai-coach-chat` edge function, redesigned chat surface with AI Elements (Conversation, Message, PromptInput, Shimmer), quick-action chips ("Why am I losing?", "Review this week", etc.)

New edge function: `supabase/functions/ai-weekly-summary/index.ts` — streams weekly analysis via Lovable AI (`openai/gpt-5.5`).
New util: `src/utils/behavioralScore.ts`, `src/utils/patternDetection.ts`, `src/utils/tradeDNA.ts`.

## Slice 3 — Progress Tracker + Leaderboard + polish

**Progress Tracker** (`/progress`):
- XP formula: `+10` per closed trade, `+25` per A/A+ grade, `+50` per green day, streak bonuses
- Levels 1–100 (curve: `100 * level^1.5`), level ring with next-level progress
- Badges (24 total): first trade, 10/50/100/500 trades, 5-day streak, no-loss week, Sharpe > 2, etc.
- Missions (weekly): 3 rotating targets with progress bars
- Habit tracker: daily journal, review session, mistake log — 30-day grid

**Leaderboard** (`/leaderboard`):
- Tabs: Global / Friends / Monthly Competition
- Rankings by: Profit / Consistency (Sharpe) / Risk-adjusted / Win Rate
- Anonymized handles from `profiles.email` prefix; opt-in flag on profile
- Podium (top 3) + table (4–100) with medal icons, delta arrows

**Database (one migration):**
```
profiles  ADD COLUMN handle text, leaderboard_opt_in bool default false,
          xp int default 0, level int default 1, current_streak int default 0
achievements: id, user_id, badge_key, unlocked_at
missions: id, user_id, mission_key, progress, target, week_start, completed
```
+ GRANTs + RLS scoped to `auth.uid()`.

**Polish pass across every existing page** — apply new tokens, glass cards, hover motion, responsive breakpoints (sm/md/lg/xl), replace any hardcoded colors with semantic tokens. Update landing page hero + auth page to Pipfolio brand.

---

## Explicitly NOT in scope
- Stripe subscriptions (call out at end of Slice 3 — needs its own build)
- New broker integrations beyond existing MT4/5 + CSV
- Web Terminal (keep as placeholder route)
- Migrating to Next.js 15 / Prisma — stays Vite + Supabase per current stack

## Delivery order
Slice 1 → user reviews → Slice 2 → user reviews → Slice 3. Each slice ends with a working, deployable build.

Approve to start **Slice 1** (shell rebrand + Dashboard).
