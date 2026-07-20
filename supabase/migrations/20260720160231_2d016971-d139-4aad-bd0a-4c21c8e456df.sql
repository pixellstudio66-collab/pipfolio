
ALTER TABLE public.broker_accounts
  ADD COLUMN IF NOT EXISTS metaapi_account_id TEXT,
  ADD COLUMN IF NOT EXISTS balance NUMERIC,
  ADD COLUMN IF NOT EXISTS equity NUMERIC,
  ADD COLUMN IF NOT EXISTS margin NUMERIC,
  ADD COLUMN IF NOT EXISTS free_margin NUMERIC,
  ADD COLUMN IF NOT EXISTS leverage INTEGER,
  ADD COLUMN IF NOT EXISTS connection_status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS last_error TEXT,
  ADD COLUMN IF NOT EXISTS open_positions_count INTEGER DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS trades_user_broker_magic_uniq
  ON public.trades (user_id, broker_account_id, magic_number)
  WHERE magic_number IS NOT NULL AND broker_account_id IS NOT NULL;
