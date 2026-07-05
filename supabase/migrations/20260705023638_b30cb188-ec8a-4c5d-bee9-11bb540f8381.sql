
CREATE TABLE public.prop_firm_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  firm TEXT,
  account_size NUMERIC NOT NULL DEFAULT 0,
  phase TEXT NOT NULL DEFAULT 'phase_1',
  profit_target_pct NUMERIC NOT NULL DEFAULT 8,
  max_daily_dd_pct NUMERIC NOT NULL DEFAULT 5,
  max_total_dd_pct NUMERIC NOT NULL DEFAULT 10,
  current_balance NUMERIC NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prop_firm_challenges TO authenticated;
GRANT ALL ON public.prop_firm_challenges TO service_role;

ALTER TABLE public.prop_firm_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own challenges"
  ON public.prop_firm_challenges FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER trg_prop_firm_challenges_updated
  BEFORE UPDATE ON public.prop_firm_challenges
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.trade_annotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trade_id UUID NOT NULL REFERENCES public.trades(id) ON DELETE CASCADE,
  timestamp_ms INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'note',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.trade_annotations TO authenticated;
GRANT ALL ON public.trade_annotations TO service_role;

ALTER TABLE public.trade_annotations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own annotations"
  ON public.trade_annotations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER trg_trade_annotations_updated
  BEFORE UPDATE ON public.trade_annotations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_trade_annotations_trade ON public.trade_annotations(trade_id, timestamp_ms);
CREATE INDEX idx_prop_firm_challenges_user ON public.prop_firm_challenges(user_id, status);
