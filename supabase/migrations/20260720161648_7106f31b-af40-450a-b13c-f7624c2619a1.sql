
-- =========================================================================
-- executions: every individual fill
-- =========================================================================
CREATE TABLE public.executions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trade_id UUID NOT NULL REFERENCES public.trades(id) ON DELETE CASCADE,
  side TEXT NOT NULL CHECK (side IN ('BUY','SELL')),
  qty NUMERIC NOT NULL CHECK (qty > 0),
  price NUMERIC NOT NULL CHECK (price >= 0),
  fee NUMERIC NOT NULL DEFAULT 0,
  venue TEXT,
  external_id TEXT, -- broker deal id / positionId for idempotent MT5 sync
  executed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (trade_id, external_id)
);

CREATE INDEX idx_executions_trade ON public.executions(trade_id, executed_at);
CREATE INDEX idx_executions_user  ON public.executions(user_id, executed_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.executions TO authenticated;
GRANT ALL ON public.executions TO service_role;

ALTER TABLE public.executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view their executions" ON public.executions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert their executions" ON public.executions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update their executions" ON public.executions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete their executions" ON public.executions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER trg_executions_updated_at
  BEFORE UPDATE ON public.executions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================================================
-- user_events: append-only audit log per trade
-- =========================================================================
CREATE TABLE public.user_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trade_id UUID REFERENCES public.trades(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_events_trade ON public.user_events(trade_id, occurred_at);
CREATE INDEX idx_user_events_user  ON public.user_events(user_id, occurred_at DESC);
CREATE INDEX idx_user_events_type  ON public.user_events(event_type);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_events TO authenticated;
GRANT ALL ON public.user_events TO service_role;

ALTER TABLE public.user_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view their events" ON public.user_events
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert their events" ON public.user_events
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete their events" ON public.user_events
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========================================================================
-- price_ticks: shared OHLCV cache
-- =========================================================================
CREATE TABLE public.price_ticks (
  id BIGSERIAL PRIMARY KEY,
  symbol TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  ts TIMESTAMPTZ NOT NULL,
  open NUMERIC NOT NULL,
  high NUMERIC NOT NULL,
  low NUMERIC NOT NULL,
  close NUMERIC NOT NULL,
  volume NUMERIC,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (symbol, timeframe, ts)
);

CREATE INDEX idx_price_ticks_lookup ON public.price_ticks(symbol, timeframe, ts DESC);

GRANT SELECT ON public.price_ticks TO authenticated;
GRANT ALL ON public.price_ticks TO service_role;

ALTER TABLE public.price_ticks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Any authenticated user can read price ticks" ON public.price_ticks
  FOR SELECT TO authenticated USING (true);
-- writes go through service role only (edge function) — no INSERT policy for authenticated

-- =========================================================================
-- pnl_snapshots: running P&L over time per trade
-- =========================================================================
CREATE TABLE public.pnl_snapshots (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trade_id UUID NOT NULL REFERENCES public.trades(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  running_pnl NUMERIC NOT NULL,
  running_price NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (trade_id, ts)
);

CREATE INDEX idx_pnl_snapshots_trade ON public.pnl_snapshots(trade_id, ts);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pnl_snapshots TO authenticated;
GRANT ALL ON public.pnl_snapshots TO service_role;

ALTER TABLE public.pnl_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view their pnl snapshots" ON public.pnl_snapshots
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert their pnl snapshots" ON public.pnl_snapshots
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete their pnl snapshots" ON public.pnl_snapshots
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
