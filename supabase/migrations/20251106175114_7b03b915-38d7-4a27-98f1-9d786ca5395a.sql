-- Create backtests table (sessions)
CREATE TABLE public.backtests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  strategy_name TEXT,
  start_date DATE,
  end_date DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create backtest_trades table
CREATE TABLE public.backtest_trades (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  backtest_id UUID NOT NULL REFERENCES public.backtests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  trade_date DATE NOT NULL,
  symbol TEXT NOT NULL,
  setup_type TEXT,
  direction TEXT NOT NULL,
  entry_price NUMERIC NOT NULL,
  stop_loss NUMERIC,
  take_profit NUMERIC,
  exit_price NUMERIC,
  position_size NUMERIC NOT NULL,
  risk_percent NUMERIC,
  result TEXT,
  pnl NUMERIC,
  rr_ratio NUMERIC,
  notes TEXT,
  screenshot_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.backtests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backtest_trades ENABLE ROW LEVEL SECURITY;

-- Policies for backtests
CREATE POLICY "Users can view own backtests" ON public.backtests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own backtests" ON public.backtests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own backtests" ON public.backtests FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own backtests" ON public.backtests FOR DELETE USING (auth.uid() = user_id);

-- Policies for backtest_trades
CREATE POLICY "Users can view own backtest trades" ON public.backtest_trades FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own backtest trades" ON public.backtest_trades FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own backtest trades" ON public.backtest_trades FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own backtest trades" ON public.backtest_trades FOR DELETE USING (auth.uid() = user_id);

-- Add updated_at triggers
CREATE TRIGGER update_backtests_updated_at BEFORE UPDATE ON public.backtests FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER update_backtest_trades_updated_at BEFORE UPDATE ON public.backtest_trades FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();