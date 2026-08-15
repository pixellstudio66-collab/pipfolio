-- =============================================================
-- SLICE 1: Self-hosted MT5 connector — schema foundation
-- =============================================================

-- 1) CONNECTORS -------------------------------------------------
CREATE TABLE public.broker_connectors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID REFERENCES public.broker_accounts(id) ON DELETE SET NULL,
  name TEXT NOT NULL DEFAULT 'MT5 Connector',
  machine_id TEXT,
  connector_version TEXT,
  token_hash TEXT NOT NULL,
  token_prefix TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  last_heartbeat_at TIMESTAMPTZ,
  last_error TEXT,
  terminal_info JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX broker_connectors_token_hash_key ON public.broker_connectors(token_hash);
CREATE INDEX broker_connectors_user_idx ON public.broker_connectors(user_id);
CREATE INDEX broker_connectors_account_idx ON public.broker_connectors(broker_account_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.broker_connectors TO authenticated;
GRANT ALL ON public.broker_connectors TO service_role;
ALTER TABLE public.broker_connectors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own connectors"
  ON public.broker_connectors FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 2) ENCRYPTED CREDENTIALS (no client access at all) ------------
CREATE TABLE public.broker_credentials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID NOT NULL REFERENCES public.broker_accounts(id) ON DELETE CASCADE,
  login_id TEXT NOT NULL,
  server_name TEXT NOT NULL,
  encrypted_password TEXT NOT NULL,
  encryption_iv TEXT NOT NULL,
  is_investor BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX broker_credentials_account_key ON public.broker_credentials(broker_account_id);

GRANT ALL ON public.broker_credentials TO service_role;
ALTER TABLE public.broker_credentials ENABLE ROW LEVEL SECURITY;
-- intentionally no policies: only service_role (edge functions) may touch this

-- 3) RAW MT5 DATA ----------------------------------------------
CREATE TABLE public.mt5_deals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID NOT NULL REFERENCES public.broker_accounts(id) ON DELETE CASCADE,
  ticket BIGINT NOT NULL,
  order_ticket BIGINT,
  position_id BIGINT,
  symbol TEXT,
  deal_type INTEGER,
  entry_type INTEGER,
  volume NUMERIC,
  price NUMERIC,
  commission NUMERIC DEFAULT 0,
  swap NUMERIC DEFAULT 0,
  profit NUMERIC DEFAULT 0,
  fee NUMERIC DEFAULT 0,
  magic BIGINT,
  reason INTEGER,
  comment TEXT,
  deal_time TIMESTAMPTZ NOT NULL,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX mt5_deals_unique ON public.mt5_deals(broker_account_id, ticket);
CREATE INDEX mt5_deals_position_idx ON public.mt5_deals(broker_account_id, position_id);
CREATE INDEX mt5_deals_time_idx ON public.mt5_deals(broker_account_id, deal_time);

GRANT SELECT ON public.mt5_deals TO authenticated;
GRANT ALL ON public.mt5_deals TO service_role;
ALTER TABLE public.mt5_deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own deals" ON public.mt5_deals
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.mt5_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID NOT NULL REFERENCES public.broker_accounts(id) ON DELETE CASCADE,
  ticket BIGINT NOT NULL,
  position_id BIGINT,
  symbol TEXT,
  order_type INTEGER,
  state INTEGER,
  volume_initial NUMERIC,
  volume_current NUMERIC,
  price_open NUMERIC,
  price_current NUMERIC,
  stop_loss NUMERIC,
  take_profit NUMERIC,
  magic BIGINT,
  comment TEXT,
  time_setup TIMESTAMPTZ,
  time_done TIMESTAMPTZ,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX mt5_orders_unique ON public.mt5_orders(broker_account_id, ticket);
CREATE INDEX mt5_orders_position_idx ON public.mt5_orders(broker_account_id, position_id);

GRANT SELECT ON public.mt5_orders TO authenticated;
GRANT ALL ON public.mt5_orders TO service_role;
ALTER TABLE public.mt5_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own orders" ON public.mt5_orders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.mt5_positions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID NOT NULL REFERENCES public.broker_accounts(id) ON DELETE CASCADE,
  ticket BIGINT NOT NULL,
  symbol TEXT,
  position_type INTEGER,
  volume NUMERIC,
  price_open NUMERIC,
  price_current NUMERIC,
  stop_loss NUMERIC,
  take_profit NUMERIC,
  profit NUMERIC,
  swap NUMERIC,
  commission NUMERIC,
  magic BIGINT,
  comment TEXT,
  time_open TIMESTAMPTZ,
  is_open BOOLEAN NOT NULL DEFAULT true,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX mt5_positions_unique ON public.mt5_positions(broker_account_id, ticket);

GRANT SELECT ON public.mt5_positions TO authenticated;
GRANT ALL ON public.mt5_positions TO service_role;
ALTER TABLE public.mt5_positions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own positions" ON public.mt5_positions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 4) ACCOUNT SNAPSHOTS -----------------------------------------
CREATE TABLE public.broker_account_snapshots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID NOT NULL REFERENCES public.broker_accounts(id) ON DELETE CASCADE,
  balance NUMERIC,
  equity NUMERIC,
  margin NUMERIC,
  free_margin NUMERIC,
  margin_level NUMERIC,
  floating_pnl NUMERIC,
  open_positions_count INTEGER DEFAULT 0,
  currency TEXT,
  leverage INTEGER,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX broker_snapshots_account_time_idx ON public.broker_account_snapshots(broker_account_id, captured_at DESC);

GRANT SELECT ON public.broker_account_snapshots TO authenticated;
GRANT ALL ON public.broker_account_snapshots TO service_role;
ALTER TABLE public.broker_account_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own snapshots" ON public.broker_account_snapshots
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 5) SYNC JOBS + LOGS ------------------------------------------
CREATE TABLE public.broker_sync_jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID NOT NULL REFERENCES public.broker_accounts(id) ON DELETE CASCADE,
  connector_id UUID REFERENCES public.broker_connectors(id) ON DELETE SET NULL,
  job_kind TEXT NOT NULL DEFAULT 'incremental',
  status TEXT NOT NULL DEFAULT 'queued',
  range_from TIMESTAMPTZ,
  range_to TIMESTAMPTZ,
  deals_received INTEGER NOT NULL DEFAULT 0,
  orders_received INTEGER NOT NULL DEFAULT 0,
  positions_received INTEGER NOT NULL DEFAULT 0,
  trades_created INTEGER NOT NULL DEFAULT 0,
  trades_updated INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX broker_sync_jobs_account_idx ON public.broker_sync_jobs(broker_account_id, created_at DESC);

GRANT SELECT ON public.broker_sync_jobs TO authenticated;
GRANT ALL ON public.broker_sync_jobs TO service_role;
ALTER TABLE public.broker_sync_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own sync jobs" ON public.broker_sync_jobs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.broker_sync_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  broker_account_id UUID REFERENCES public.broker_accounts(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.broker_sync_jobs(id) ON DELETE CASCADE,
  level TEXT NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX broker_sync_logs_account_idx ON public.broker_sync_logs(broker_account_id, created_at DESC);

GRANT SELECT ON public.broker_sync_logs TO authenticated;
GRANT ALL ON public.broker_sync_logs TO service_role;
ALTER TABLE public.broker_sync_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own sync logs" ON public.broker_sync_logs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 6) broker_accounts extensions --------------------------------
ALTER TABLE public.broker_accounts
  ADD COLUMN IF NOT EXISTS sync_source TEXT NOT NULL DEFAULT 'metaapi',
  ADD COLUMN IF NOT EXISTS connector_id UUID REFERENCES public.broker_connectors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_deal_time TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS margin_level NUMERIC,
  ADD COLUMN IF NOT EXISTS floating_pnl NUMERIC;

-- 7) updated_at triggers ---------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_broker_connectors_updated BEFORE UPDATE ON public.broker_connectors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_broker_credentials_updated BEFORE UPDATE ON public.broker_credentials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_mt5_positions_updated BEFORE UPDATE ON public.mt5_positions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_broker_sync_jobs_updated BEFORE UPDATE ON public.broker_sync_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();