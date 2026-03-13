
-- Create broker_accounts table for MT4/MT5 linked accounts
CREATE TABLE public.broker_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  account_name TEXT NOT NULL,
  broker_name TEXT,
  server_name TEXT,
  login_id TEXT,
  platform TEXT NOT NULL DEFAULT 'mt5',
  account_type TEXT NOT NULL DEFAULT 'live',
  currency TEXT DEFAULT 'USD',
  is_active BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMP WITH TIME ZONE,
  total_trades_imported INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.broker_accounts ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view own broker accounts" ON public.broker_accounts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own broker accounts" ON public.broker_accounts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own broker accounts" ON public.broker_accounts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own broker accounts" ON public.broker_accounts FOR DELETE USING (auth.uid() = user_id);

-- Add broker_account_id to trades table for linking
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS broker_account_id UUID REFERENCES public.broker_accounts(id) ON DELETE SET NULL;
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS magic_number TEXT;
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS swap NUMERIC DEFAULT 0;
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS commission NUMERIC DEFAULT 0;
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS trade_duration_minutes INTEGER;
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'manual';

-- Updated_at trigger
CREATE TRIGGER update_broker_accounts_updated_at BEFORE UPDATE ON public.broker_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
